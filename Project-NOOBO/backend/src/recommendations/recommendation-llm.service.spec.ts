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
    vi.useRealTimers();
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
    const cfg = makeConfig({
      LLM_API_URL: 'https://api.openai.com/v1/chat/completions',
      LLM_API_KEY: 'test-key',
    });

    const s1 = new RecommendationLlmService(cfg as never);
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response('server error', { status: 500 }),
    );
    expect(await s1.evaluateCandidates(sampleInput)).toBeNull();

    const s2 = new RecommendationLlmService(cfg as never);
    vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new Error('timeout'));
    expect(await s2.evaluateCandidates(sampleInput)).toBeNull();

    const s3 = new RecommendationLlmService(cfg as never);
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({ choices: [{ message: { content: 'not json' } }] }),
        { status: 200 },
      ),
    );
    expect(await s3.evaluateCandidates(sampleInput)).toBeNull();
  });

  it('deduplicates concurrent identical requests into a single upstream fetch', async () => {
    let resolveFetch!: (res: Response) => void;
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(
      () =>
        new Promise<Response>((resolve) => {
          resolveFetch = resolve;
        }),
    );
    const service = new RecommendationLlmService(
      makeConfig({
        LLM_API_URL: 'https://api.openai.com/v1/chat/completions',
        LLM_API_KEY: 'test-key',
      }) as never,
    );

    const p1 = service.evaluateCandidates(sampleInput);
    const p2 = service.evaluateCandidates(sampleInput);

    resolveFetch(
      new Response(
        JSON.stringify({
          choices: [
            {
              message: {
                content: JSON.stringify({
                  evaluations: [
                    { candidate_index: 1, context_score: 88, alasan: 'Cocok.' },
                  ],
                }),
              },
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    const [r1, r2] = await Promise.all([p1, p2]);
    expect(fetchSpy).toHaveBeenCalledOnce();
    expect(r1?.get(1)?.contextScore).toBe(88);
    expect(r2).toEqual(r1);
  });

  it('pauses upstream calls during cooldown after HTTP 429 and resumes afterwards', async () => {
    vi.useFakeTimers();
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response('rate limited', {
          status: 429,
          headers: { 'Retry-After': '30' },
        }),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            choices: [
              {
                message: {
                  content: JSON.stringify({
                    evaluations: [
                      { candidate_index: 1, context_score: 91, alasan: 'OK.' },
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
        LLM_API_URL: 'https://api.openai.com/v1/chat/completions',
        LLM_API_KEY: 'test-key',
      }) as never,
    );

    expect(await service.evaluateCandidates(sampleInput)).toBeNull();
    // Still inside 30s Retry-After cooldown -> skips fetch completely
    expect(await service.evaluateCandidates(sampleInput)).toBeNull();
    expect(fetchSpy).toHaveBeenCalledOnce();

    vi.advanceTimersByTime(30_001);
    const recovered = await service.evaluateCandidates(sampleInput);
    expect(fetchSpy).toHaveBeenCalledTimes(2);
    expect(recovered?.get(1)?.contextScore).toBe(91);
  });

  it('opens circuit breaker cooldown after 3 consecutive upstream failures', async () => {
    vi.useFakeTimers();
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockRejectedValue(new Error('network down'));
    const service = new RecommendationLlmService(
      makeConfig({
        LLM_API_URL: 'https://api.openai.com/v1/chat/completions',
        LLM_API_KEY: 'test-key',
      }) as never,
    );

    for (let i = 0; i < 3; i++) {
      expect(await service.evaluateCandidates(sampleInput)).toBeNull();
    }
    expect(fetchSpy).toHaveBeenCalledTimes(3);

    // 4th call during cooldown skips upstream fetch
    expect(await service.evaluateCandidates(sampleInput)).toBeNull();
    expect(fetchSpy).toHaveBeenCalledTimes(3);
  });

  it('enforces global per-minute LLM quota and falls back locally once reached', async () => {
    vi.useFakeTimers();
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(async () =>
      new Response(
        JSON.stringify({
          choices: [
            {
              message: {
                content: JSON.stringify({
                  evaluations: [
                    { candidate_index: 1, context_score: 85, alasan: 'Cocok.' },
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
        LLM_API_URL: 'https://api.openai.com/v1/chat/completions',
        LLM_API_KEY: 'test-key',
      }) as never,
    );

    for (let i = 0; i < 20; i++) {
      const uniqueInput: LlmRecommendationInput = {
        ...sampleInput,
        fsk: { ...sampleInput.fsk, nama_kegiatan: `Kegiatan ${i}` },
      };
      expect(await service.evaluateCandidates(uniqueInput)).not.toBeNull();
    }
    expect(fetchSpy).toHaveBeenCalledTimes(20);

    // 21st unique call within the same minute falls back without hitting fetch
    const extraInput: LlmRecommendationInput = {
      ...sampleInput,
      fsk: { ...sampleInput.fsk, nama_kegiatan: 'Kegiatan 21' },
    };
    expect(await service.evaluateCandidates(extraInput)).toBeNull();
    expect(fetchSpy).toHaveBeenCalledTimes(20);
  });
});
