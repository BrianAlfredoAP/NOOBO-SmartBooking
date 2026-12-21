import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  RecommendationLlmService,
  type LlmRecommendationInput,
} from './recommendation-llm.service.js';

const sampleInput: LlmRecommendationInput = {
  fsk: {
    nama_kegiatan: 'Latihan Tari Tradisional',
    tujuan_kegiatan: 'Latihan rutin\nCatatan: butuh ruang luas tanpa meja tetap',
    jumlah_peserta: 25,
    waktu_mulai: '15:00',
    waktu_selesai: '18:00',
    kebutuhan_logistik: [{ jenis_kebutuhan: 'Sound System', jumlah: 1 }],
  },
  candidates: [
    {
      candidate_index: 0,
      nama_paket: 'Paket Lab Komputer',
      skor_sistem: 72,
      ruangan: {
        nama_ruangan: 'Lab Komputer Terpadu',
        jenis: 'Laboratorium',
        lokasi: 'Gedung Lab Lt. 1',
        kapasitas: 50,
        kondisi_fasilitas: 'Baik',
        fasilitas: ['Komputer', 'AC'],
        deskripsi: 'Ruang praktikum dengan 50 meja komputer tetap',
      },
      logistik: [
        { nama_logistik: 'Portable Sound System', jumlah: 1, stok_tersedia: 4 },
      ],
      alasan_sistem: 'Kapasitas 50 untuk 25 peserta',
    },
    {
      candidate_index: 1,
      nama_paket: 'Paket Auditorium Utama',
      skor_sistem: 60,
      ruangan: {
        nama_ruangan: 'Auditorium Utama',
        jenis: 'Auditorium',
        lokasi: 'Gedung A',
        kapasitas: 350,
        kondisi_fasilitas: 'Sangat Baik',
        fasilitas: ['Panggung', 'Sound System'],
        deskripsi: 'Aula luas dengan panggung terbuka',
      },
      logistik: [],
      alasan_sistem: 'Kapasitas 350 untuk 25 peserta',
    },
  ],
};

function makeConfig(values: Record<string, unknown>) {
  return {
    get: (key: string) => values[key],
  };
}

describe('RecommendationLlmService', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('skips external call and returns null when LLM_API_KEY is not configured', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const service = new RecommendationLlmService(
      makeConfig({
        LLM_API_URL: 'https://api.openai.com/v1/chat/completions',
      }) as never,
    );

    const result = await service.evaluateCandidates(sampleInput);

    expect(result).toBeNull();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('parses grounded evaluations, ignores unknown indices, clamps scores, and caches results', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          choices: [
            {
              message: {
                content:
                  '```json\n{"evaluations":[{"candidate_index":0,"context_score":-10,"alasan":"Lab komputer penuh meja tetap, kurang cocok untuk tari."},{"candidate_index":1,"context_score":115,"alasan":"Auditorium memiliki area panggung luas untuk 25 peserta latihan tari."},{"candidate_index":99,"context_score":90,"alasan":"Ruang fiktif"}]}\n```',
              },
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );
    const service = new RecommendationLlmService(
      makeConfig({
        LLM_API_URL: 'https://api.openai.com/v1/chat/completions',
        LLM_API_KEY: 'test-key',
        LLM_MODEL: 'gpt-4o-mini',
        LLM_TIMEOUT_MS: 3000,
      }) as never,
    );

    const first = await service.evaluateCandidates(sampleInput);
    const second = await service.evaluateCandidates(sampleInput);

    expect(fetchSpy).toHaveBeenCalledOnce();
    expect(first?.size).toBe(2);
    expect(first?.get(0)).toEqual({
      contextScore: 0,
      alasan: 'Lab komputer penuh meja tetap, kurang cocok untuk tari.',
    });
    expect(first?.get(1)).toEqual({
      contextScore: 100,
      alasan: 'Auditorium memiliki area panggung luas untuk 25 peserta latihan tari.',
    });
    expect(first?.has(99)).toBe(false);
    expect(second).toEqual(first);
  });

  it('allows localhost endpoints without an API key', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          choices: [
            {
              message: {
                content: JSON.stringify({
                  evaluations: [
                    {
                      candidate_index: 1,
                      context_score: 92,
                      alasan: 'Cocok untuk latihan tari.',
                    },
                  ],
                }),
              },
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );
    const service = new RecommendationLlmService(
      makeConfig({
        LLM_API_URL: 'http://localhost:11434/v1/chat/completions',
        LLM_MODEL: 'llama3.2',
      }) as never,
    );

    const result = await service.evaluateCandidates(sampleInput);

    expect(fetchSpy).toHaveBeenCalledOnce();
    expect(result?.get(1)?.contextScore).toBe(92);
  });

  it('returns null gracefully on HTTP failure, timeout, or invalid JSON', async () => {
    const service = new RecommendationLlmService(
      makeConfig({
        LLM_API_URL: 'https://api.openai.com/v1/chat/completions',
        LLM_API_KEY: 'test-key',
      }) as never,
    );

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response('rate limited', { status: 429 }),
    );
    expect(await service.evaluateCandidates(sampleInput)).toBeNull();

    vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new Error('timeout'));
    expect(await service.evaluateCandidates(sampleInput)).toBeNull();

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({ choices: [{ message: { content: 'not json' } }] }),
        { status: 200 },
      ),
    );
    expect(await service.evaluateCandidates(sampleInput)).toBeNull();
  });
});
