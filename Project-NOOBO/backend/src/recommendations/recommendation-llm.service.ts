import { createHash } from 'node:crypto';
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export interface LlmCandidateInput {
  candidate_index: number;
  nama_paket: string;
  skor_sistem: number;
  ruangan: {
    nama_ruangan: string;
    jenis: string;
    lokasi: string;
    kapasitas: number;
    kondisi_fasilitas: string;
    fasilitas: string[];
    deskripsi: string;
  };
  logistik: Array<{
    nama_logistik: string;
    jumlah: number;
    stok_tersedia: number;
  }>;
  alasan_sistem: string;
}

export interface LlmRecommendationInput {
  fsk: {
    nama_kegiatan: string;
    tujuan_kegiatan: string;
    jumlah_peserta: number;
    waktu_mulai: string;
    waktu_selesai: string;
    kebutuhan_logistik: Array<{ jenis_kebutuhan: string; jumlah: number }>;
  };
  candidates: LlmCandidateInput[];
}

export interface LlmCandidateEvaluation {
  contextScore: number;
  alasan: string;
}

interface CacheEntry {
  expiresAt: number;
  value: Map<number, LlmCandidateEvaluation>;
}

const CACHE_TTL_MS = 5 * 60_000;
const CACHE_MAX_ENTRIES = 50;
const MAX_REASON_LENGTH = 500;
const GLOBAL_RATE_LIMIT_MAX = 20;
const GLOBAL_RATE_LIMIT_WINDOW_MS = 60_000;
const FAILURE_THRESHOLD = 3;
const COOLDOWN_MS = 60_000;
const MIN_RETRY_AFTER_MS = 10_000;
const MAX_RETRY_AFTER_MS = 5 * 60_000;

const SYSTEM_PROMPT = [
  'Kamu adalah asisten rekomendasi peminjaman ruangan dan logistik kampus.',
  'Tugasmu menilai kesesuaian setiap kandidat paket ruangan yang SUDAH TERVERIFIKASI TERSEDIA terhadap konteks kegiatan (nama kegiatan, tujuan, organisasi, catatan khusus, kebutuhan lain, jumlah peserta, waktu, dan logistik).',
  'Aturan ketat:',
  '1. JANGAN mengarang ruangan, fasilitas, jumlah stok, atau fakta di luar data JSON yang diberikan.',
  '2. Nilai context_score (0-100): beri skor tinggi (80-100) jika jenis ruangan, deskripsi, fasilitas bawaan, kapasitas, dan lokasi sangat cocok dengan kegiatan & catatan khusus; beri skor rendah (0-40) jika tidak cocok (misalnya aktivitas gerak/tari di lab komputer, atau acara formal besar di ruang rapat kecil).',
  '3. Tulis "alasan" singkat dalam Bahasa Indonesia (maksimal 2 kalimat) yang hanya menyebut data faktual dari kandidat (kapasitas, kesesuaian kegiatan/catatan khusus, fasilitas bawaan, dan stok logistik bila ada).',
  '4. Balas HANYA JSON valid dengan format: {"evaluations":[{"candidate_index":0,"context_score":90,"alasan":"..."}]}',
].join('\n');

@Injectable()
export class RecommendationLlmService {
  private readonly logger = new Logger(RecommendationLlmService.name);
  private readonly cache = new Map<string, CacheEntry>();
  private readonly inFlight = new Map<
    string,
    Promise<Map<number, LlmCandidateEvaluation> | null>
  >();
  private readonly callTimestamps: number[] = [];
  private consecutiveFailures = 0;
  private cooldownUntil = 0;

  constructor(private readonly config: ConfigService) {}

  async evaluateCandidates(
    input: LlmRecommendationInput,
  ): Promise<Map<number, LlmCandidateEvaluation> | null> {
    if (input.candidates.length === 0) return null;

    const apiUrl =
      this.config.get<string>('LLM_API_URL') ??
      'https://api.openai.com/v1/chat/completions';
    const apiKey = this.config.get<string>('LLM_API_KEY');
    const model = this.config.get<string>('LLM_MODEL') ?? 'gpt-4o-mini';
    const timeoutMs = this.config.get<number>('LLM_TIMEOUT_MS') ?? 5000;

    if (!apiKey && !isLocalUrl(apiUrl)) {
      return null;
    }

    const payloadJson = JSON.stringify(input);
    const cacheKey = createHash('sha256')
      .update(`${model}:${payloadJson}`)
      .digest('hex');
    const cached = this.readCache(cacheKey);
    if (cached) return cached;

    const existing = this.inFlight.get(cacheKey);
    if (existing) return existing;

    const now = Date.now();
    if (now < this.cooldownUntil) {
      this.logger.warn(
        'LLM recommendation is in cooldown after upstream errors; falling back to local scoring',
      );
      return null;
    }

    if (!this.consumeGlobalQuota(now)) {
      this.logger.warn(
        'Global LLM recommendation rate limit reached; falling back to local scoring',
      );
      return null;
    }

    const validIndices = new Set(
      input.candidates.map((candidate) => candidate.candidate_index),
    );
    const pending = this.fetchEvaluations(
      apiUrl,
      apiKey,
      model,
      timeoutMs,
      payloadJson,
      cacheKey,
      validIndices,
    );
    this.inFlight.set(cacheKey, pending);

    try {
      return await pending;
    } finally {
      this.inFlight.delete(cacheKey);
    }
  }

  private async fetchEvaluations(
    apiUrl: string,
    apiKey: string | undefined,
    model: string,
    timeoutMs: number,
    payloadJson: string,
    cacheKey: string,
    validIndices: Set<number>,
  ): Promise<Map<number, LlmCandidateEvaluation> | null> {
    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (apiKey) {
        headers.Authorization = `Bearer ${apiKey}`;
      }

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          model,
          temperature: 0,
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: SYSTEM_PROMPT },
            { role: 'user', content: payloadJson },
          ],
        }),
        signal: AbortSignal.timeout(timeoutMs),
      });

      if (!response.ok) {
        if (response.status === 429) {
          const retryMs = parseRetryAfterMs(
            response.headers.get('retry-after'),
          );
          this.cooldownUntil = Date.now() + retryMs;
          this.consecutiveFailures = 0;
          this.logger.warn(
            `LLM rate limited (HTTP 429); pausing upstream calls for ${Math.round(retryMs / 1000)}s`,
          );
          return null;
        }
        this.recordFailure();
        this.logger.warn(
          `LLM recommendation request failed with HTTP ${response.status}; falling back to local scoring`,
        );
        return null;
      }

      const body: unknown = await response.json();
      const content = extractMessageContent(body);
      if (!content) {
        this.recordFailure();
        this.logger.warn(
          'LLM recommendation returned empty content; falling back to local scoring',
        );
        return null;
      }

      const parsed = parseEvaluations(content, validIndices);
      if (parsed.size === 0) {
        this.recordFailure();
        this.logger.warn(
          'LLM recommendation returned no valid evaluations; falling back to local scoring',
        );
        return null;
      }

      this.consecutiveFailures = 0;
      this.writeCache(cacheKey, parsed);
      return parsed;
    } catch (error) {
      this.recordFailure();
      const message = error instanceof Error ? error.message : String(error);
      this.logger.warn(
        `LLM recommendation unavailable (${message}); falling back to local scoring`,
      );
      return null;
    }
  }

  private consumeGlobalQuota(now: number): boolean {
    const windowStart = now - GLOBAL_RATE_LIMIT_WINDOW_MS;
    while (
      this.callTimestamps.length > 0 &&
      this.callTimestamps[0] <= windowStart
    ) {
      this.callTimestamps.shift();
    }
    if (this.callTimestamps.length >= GLOBAL_RATE_LIMIT_MAX) {
      return false;
    }
    this.callTimestamps.push(now);
    return true;
  }

  private recordFailure(): void {
    this.consecutiveFailures += 1;
    if (this.consecutiveFailures >= FAILURE_THRESHOLD) {
      this.cooldownUntil = Date.now() + COOLDOWN_MS;
      this.consecutiveFailures = 0;
      this.logger.warn(
        `LLM failed ${FAILURE_THRESHOLD} times consecutively; pausing upstream calls for ${COOLDOWN_MS / 1000}s`,
      );
    }
  }

  private readCache(key: string): Map<number, LlmCandidateEvaluation> | null {
    const entry = this.cache.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
      this.cache.delete(key);
      return null;
    }
    return entry.value;
  }

  private writeCache(
    key: string,
    value: Map<number, LlmCandidateEvaluation>,
  ): void {
    if (this.cache.size >= CACHE_MAX_ENTRIES) {
      const oldestKey = this.cache.keys().next().value;
      if (oldestKey !== undefined) this.cache.delete(oldestKey);
    }
    this.cache.set(key, {
      expiresAt: Date.now() + CACHE_TTL_MS,
      value,
    });
  }
}

function parseRetryAfterMs(headerValue: string | null): number {
  if (!headerValue) return COOLDOWN_MS;
  const seconds = Number(headerValue.trim());
  if (!Number.isFinite(seconds) || seconds <= 0) return COOLDOWN_MS;
  return Math.min(
    MAX_RETRY_AFTER_MS,
    Math.max(MIN_RETRY_AFTER_MS, Math.round(seconds * 1000)),
  );
}

function isLocalUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return (
      parsed.hostname === 'localhost' ||
      parsed.hostname === '127.0.0.1' ||
      parsed.hostname === '::1'
    );
  } catch {
    return false;
  }
}

function extractMessageContent(body: unknown): string | null {
  if (!body || typeof body !== 'object' || !('choices' in body)) return null;
  const choices = body.choices;
  if (!Array.isArray(choices) || choices.length === 0) return null;
  const first: unknown = choices[0];
  if (!first || typeof first !== 'object' || !('message' in first)) return null;
  const message = first.message;
  if (!message || typeof message !== 'object' || !('content' in message)) {
    return null;
  }
  return typeof message.content === 'string' ? message.content : null;
}

function parseEvaluations(
  rawContent: string,
  validIndices: Set<number>,
): Map<number, LlmCandidateEvaluation> {
  const cleaned = rawContent
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/, '');

  let decoded: unknown;
  try {
    decoded = JSON.parse(cleaned);
  } catch {
    return new Map();
  }

  if (!decoded || typeof decoded !== 'object' || !('evaluations' in decoded)) {
    return new Map();
  }
  const items = decoded.evaluations;
  if (!Array.isArray(items)) return new Map();

  const result = new Map<number, LlmCandidateEvaluation>();
  for (const item of items) {
    if (!item || typeof item !== 'object') continue;
    const index = 'candidate_index' in item ? Number(item.candidate_index) : NaN;
    const rawScore = 'context_score' in item ? Number(item.context_score) : NaN;
    const rawReason =
      'alasan' in item && typeof item.alasan === 'string'
        ? item.alasan.trim()
        : '';

    if (
      !Number.isInteger(index) ||
      !validIndices.has(index) ||
      !Number.isFinite(rawScore) ||
      result.has(index)
    ) {
      continue;
    }

    const clampedScore = Math.max(0, Math.min(100, Math.round(rawScore * 100) / 100));
    result.set(index, {
      contextScore: clampedScore,
      alasan: rawReason.slice(0, MAX_REASON_LENGTH),
    });
  }

  return result;
}
