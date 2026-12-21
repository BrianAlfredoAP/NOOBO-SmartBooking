import { afterEach, describe, expect, it, vi } from 'vitest';
import { NotFoundException } from '@nestjs/common';
import {
  BusinessException,
  type BusinessExceptionResponse,
} from '../common/exceptions/business.exception.js';
import { DetailKebutuhanFsk } from '../entities/fsk/detail-kebutuhan-fsk.entity.js';
import { SpesifikasiKebutuhan } from '../entities/fsk/spesifikasi-kebutuhan.entity.js';
import { Logistik } from '../entities/logistics/logistik.entity.js';
import { Ruangan } from '../entities/logistics/ruangan.entity.js';
import type { RecommendationLlmService } from './recommendation-llm.service.js';
import { RecommendationsService } from './recommendations.service.js';

const user = { id: 1, email: 'mahasiswa@campus.ac.id', role: 'PEMINJAM' };

const fskRecord = {
  fsk: SpesifikasiKebutuhan.fromRow({
    id_fsk: 1,
    id_user: 1,
    nama_kegiatan: 'Seminar',
    tanggal_mulai: '2099-01-10',
    tanggal_selesai: '2099-01-10',
    waktu_mulai: '08:00',
    waktu_selesai: '17:00',
    jumlah_peserta: 100,
    tujuan_kegiatan: 'Belajar',
    status: 'DRAFT',
    created_at: '2099-01-01',
  }),
  details: [
    DetailKebutuhanFsk.fromRow({
      id_detail_kebutuhan: 1,
      id_fsk: 1,
      kategori: 'RUANGAN',
      jenis_kebutuhan: 'Auditorium',
      jumlah: 1,
      keterangan: null,
    }),
    DetailKebutuhanFsk.fromRow({
      id_detail_kebutuhan: 2,
      id_fsk: 1,
      kategori: 'LOGISTIK',
      jenis_kebutuhan: 'Proyektor',
      jumlah: 2,
      keterangan: null,
    }),
  ],
};

const room = (
  id: number,
  kapasitas: number,
  overrides: Partial<{
    nama_ruangan: string;
    jenis: string;
    fasilitas: string[];
    kondisi_fasilitas: string;
  }> = {},
) =>
  Ruangan.fromRow({
    id_ruangan: id,
    nama_ruangan: overrides.nama_ruangan ?? `Room ${id}`,
    jenis: overrides.jenis ?? 'Auditorium',
    lokasi: 'Gedung A',
    kapasitas,
    kondisi_fasilitas: overrides.kondisi_fasilitas ?? 'Baik',
    fasilitas: overrides.fasilitas ?? [],
    status_aktif: 1,
  });

const proyektor = Logistik.fromRow({
  id_logistik: 1,
  nama_logistik: 'Proyektor',
  jenis: 'Elektronik',
  stok_total: 10,
  kondisi_fasilitas: 'Baik',
  status_aktif: 1,
});

const packageView = {
  id_paket: 1,
  id_fsk: 1,
  nama_paket: 'Paket Room 1',
  skor: 92.5,
  alasan: 'Kapasitas 100 untuk 100 peserta',
  snapshot: null,
  dipilih: true,
  dibuat_pada: new Date(),
  ruangan: { id_ruangan: 1, nama_ruangan: 'Room 1' },
  logistik: [
    { id_logistik: 1, nama_logistik: 'Proyektor', jumlah: 2 },
  ],
};

async function expectBusinessCode(
  promise: Promise<unknown>,
  code: string,
): Promise<void> {
  try {
    await promise;
    throw new Error('Expected BusinessException');
  } catch (error) {
    expect(error).toMatchObject({ code });
  }
}

function setup(llm?: Pick<RecommendationLlmService, 'evaluateCandidates'>) {
  const fskService = { findOwned: vi.fn().mockResolvedValue(fskRecord) };
  const availability = {
    checkRoomConflict: vi.fn().mockResolvedValue(false),
    availableStock: vi.fn().mockResolvedValue(10),
    findRoomAllocations: vi.fn().mockResolvedValue([]),
  };
  const repo = {
    findLogisticCandidates: vi.fn().mockResolvedValue([proyektor]),
    findCandidateRooms: vi
      .fn()
      .mockResolvedValue([room(1, 100), room(2, 200), room(3, 400)]),
    replacePackages: vi.fn().mockResolvedValue(undefined),
    findByFsk: vi.fn().mockResolvedValue([packageView]),
    findById: vi.fn().mockResolvedValue(packageView),
    markSelected: vi.fn().mockResolvedValue(undefined),
  };
  const service = new RecommendationsService(
    fskService as never,
    availability as never,
    repo as never,
    llm as never,
  );
  return { fskService, availability, repo, service };
}

describe('RecommendationsService', () => {
  it('builds at most three packages sorted by score with factual reasons', async () => {
    const { repo, service } = setup();

    const result = await service.generate(1, user);

    expect(repo.replacePackages).toHaveBeenCalledOnce();
    const drafts = repo.replacePackages.mock.calls[0][1];
    expect(drafts).toHaveLength(3);
    expect(drafts.map((draft: { id_ruangan: number }) => draft.id_ruangan)).toEqual([1, 2, 3]);
    expect(drafts[0].alasan).toContain('Kapasitas 100 untuk 100 peserta');
    expect(drafts[0].alasan).toContain(
      'Stok Proyektor 10 tersedia untuk kebutuhan 2',
    );
    expect(drafts[0].logistik).toEqual([{ id_logistik: 1, jumlah: 2 }]);
    expect(result.data).toEqual([packageView]);
  });

  it('picks the tightest stock that covers the need', async () => {
    const { availability, repo, service } = setup();
    const cadangan = Logistik.fromRow({
      id_logistik: 2,
      nama_logistik: 'Proyektor Cadangan',
      jenis: 'Elektronik',
      stok_total: 3,
      kondisi_fasilitas: 'Baik',
      status_aktif: 1,
    });
    repo.findLogisticCandidates.mockResolvedValue([proyektor, cadangan]);
    availability.availableStock
      .mockResolvedValueOnce(10)
      .mockResolvedValueOnce(3);

    await service.generate(1, user);

    const drafts = repo.replacePackages.mock.calls[0][1];
    expect(drafts[0].logistik).toEqual([{ id_logistik: 2, jumlah: 2 }]);
  });

  it('prioritizes room type matching event title and purpose over tighter mismatched room', async () => {
    const { fskService, repo, service } = setup();
    fskService.findOwned.mockResolvedValue({
      fsk: SpesifikasiKebutuhan.fromRow({
        id_fsk: 1,
        id_user: 1,
        nama_kegiatan: 'Pelatihan Coding Python',
        tanggal_mulai: '2099-01-10',
        tanggal_selesai: '2099-01-10',
        waktu_mulai: '08:00',
        waktu_selesai: '12:00',
        jumlah_peserta: 25,
        tujuan_kegiatan: 'Praktikum pemrograman\nCatatan: butuh komputer',
        status: 'DRAFT',
        created_at: '2099-01-01',
      }),
      details: [],
    });
    repo.findCandidateRooms.mockResolvedValue([
      room(1, 30, { nama_ruangan: 'Ruang Rapat UKM', jenis: 'Ruang Rapat' }),
      room(2, 50, {
        nama_ruangan: 'Lab Komputer Terpadu',
        jenis: 'Laboratorium',
        fasilitas: ['Komputer', 'AC'],
      }),
    ]);

    await service.generate(1, user);

    const drafts = repo.replacePackages.mock.calls[0][1];
    expect(drafts[0].id_ruangan).toBe(2);
    expect(drafts[0].alasan).toContain('sesuai konteks kegiatan');
    expect(drafts[0].alasan).toContain('Fasilitas bawaan relevan: Komputer');
  });

  it('uses built-in room facilities to reduce portable logistic needs', async () => {
    const { availability, repo, service } = setup();
    repo.findCandidateRooms.mockResolvedValue([
      room(1, 100, {
        nama_ruangan: 'Auditorium Lengkap',
        fasilitas: ['Proyektor LCD'],
      }),
    ]);
    availability.availableStock.mockResolvedValue(1);

    await service.generate(1, user);

    const drafts = repo.replacePackages.mock.calls[0][1];
    expect(drafts[0].logistik).toEqual([{ id_logistik: 1, jumlah: 1 }]);
    expect(drafts[0].alasan).toContain(
      'Fasilitas bawaan ruangan mencakup Proyektor',
    );
  });

  it('diversifies top three packages across room types when more than three rooms fit', async () => {
    const { fskService, repo, service } = setup();
    fskService.findOwned.mockResolvedValue({
      ...fskRecord,
      details: [],
    });
    repo.findCandidateRooms.mockResolvedValue([
      room(1, 100, { nama_ruangan: 'Rapat A', jenis: 'Ruang Rapat' }),
      room(2, 105, { nama_ruangan: 'Rapat B', jenis: 'Ruang Rapat' }),
      room(3, 110, { nama_ruangan: 'Rapat C', jenis: 'Ruang Rapat' }),
      room(4, 150, { nama_ruangan: 'Seminar A', jenis: 'Ruang Seminar' }),
      room(5, 200, { nama_ruangan: 'Auditorium A', jenis: 'Auditorium' }),
    ]);

    await service.generate(1, user);

    const drafts = repo.replacePackages.mock.calls[0][1];
    expect(drafts).toHaveLength(3);
    expect(drafts.map((d: { id_ruangan: number }) => d.id_ruangan)).toEqual(
      expect.arrayContaining([1, 4, 5]),
    );
  });

  it('adds an alternative logistic package when only one room is free and multiple logistic items fit', async () => {
    const { availability, repo, service } = setup();
    const cadangan = Logistik.fromRow({
      id_logistik: 2,
      nama_logistik: 'Proyektor Cadangan',
      jenis: 'Elektronik',
      stok_total: 3,
      kondisi_fasilitas: 'Baik',
      status_aktif: 1,
    });
    repo.findCandidateRooms.mockResolvedValue([room(1, 100)]);
    repo.findLogisticCandidates.mockResolvedValue([proyektor, cadangan]);
    availability.availableStock
      .mockResolvedValueOnce(10)
      .mockResolvedValueOnce(3);

    await service.generate(1, user);

    const drafts = repo.replacePackages.mock.calls[0][1];
    expect(drafts).toHaveLength(2);
    expect(drafts[0].logistik).toEqual([{ id_logistik: 2, jumlah: 2 }]);
    expect(drafts[1].nama_paket).toContain('Alternatif Logistik');
    expect(drafts[1].logistik).toEqual([{ id_logistik: 1, jumlah: 2 }]);
  });

  it('applies LLM semantic context scores and explanations when available', async () => {
    const llm = {
      evaluateCandidates: vi.fn().mockResolvedValue(
        new Map([
          [
            0,
            {
              contextScore: 10,
              alasan: 'Lab komputer kurang sesuai untuk latihan tari karena penuh meja.',
            },
          ],
          [
            1,
            {
              contextScore: 95,
              alasan: 'Auditorium memiliki area luas untuk 25 peserta latihan tari.',
            },
          ],
        ]),
      ),
    };
    const { fskService, repo, service } = setup(llm);
    fskService.findOwned.mockResolvedValue({
      fsk: SpesifikasiKebutuhan.fromRow({
        id_fsk: 1,
        id_user: 1,
        nama_kegiatan: 'Latihan Tari Tradisional',
        tanggal_mulai: '2099-01-10',
        tanggal_selesai: '2099-01-10',
        waktu_mulai: '15:00',
        waktu_selesai: '18:00',
        jumlah_peserta: 25,
        tujuan_kegiatan: 'Latihan gerak\nCatatan: butuh ruang luas tanpa meja tetap',
        status: 'DRAFT',
        created_at: '2099-01-01',
      }),
      details: [],
    });
    repo.findCandidateRooms.mockResolvedValue([
      room(1, 50, { nama_ruangan: 'Lab Komputer', jenis: 'Laboratorium' }),
      room(2, 350, { nama_ruangan: 'Auditorium Utama', jenis: 'Auditorium' }),
    ]);

    await service.generate(1, user);

    expect(llm.evaluateCandidates).toHaveBeenCalledOnce();
    const drafts = repo.replacePackages.mock.calls[0][1];
    expect(drafts[0].id_ruangan).toBe(2);
    expect(drafts[0].alasan).toBe(
      'Auditorium memiliki area luas untuk 25 peserta latihan tari.',
    );
  });

  it('falls back to local scoring and template reason when LLM returns null', async () => {
    const llm = { evaluateCandidates: vi.fn().mockResolvedValue(null) };
    const { repo, service } = setup(llm);

    await service.generate(1, user);

    expect(llm.evaluateCandidates).toHaveBeenCalledOnce();
    const drafts = repo.replacePackages.mock.calls[0][1];
    expect(drafts).toHaveLength(3);
    expect(drafts[0].alasan).toContain('Kapasitas 100 untuk 100 peserta');
  });

  it('returns NO_PACKAGE_AVAILABLE with specific shortage details when stock is insufficient', async () => {
    const { availability, repo, service } = setup();
    availability.availableStock.mockResolvedValue(1);

    try {
      await service.generate(1, user);
      throw new Error('Expected BusinessException');
    } catch (error) {
      expect(error).toBeInstanceOf(BusinessException);
      if (!(error instanceof BusinessException)) throw error;
      expect(error.code).toBe('NO_PACKAGE_AVAILABLE');
      const body = error.getResponse() as BusinessExceptionResponse;
      expect(body.errors?.[0]).toContain('Stok Proyektor tidak mencukupi');
      expect(body.errors?.[0]).toContain('tersedia maksimal 1');
    }
    expect(repo.replacePackages).not.toHaveBeenCalled();
  });

  it('returns NO_PACKAGE_AVAILABLE with an alternative time slot when every room is booked', async () => {
    const { availability, fskService, repo, service } = setup();
    fskService.findOwned.mockResolvedValue({
      ...fskRecord,
      fsk: SpesifikasiKebutuhan.fromRow({
        id_fsk: 1,
        id_user: 1,
        nama_kegiatan: 'Seminar',
        tanggal_mulai: '2099-01-10',
        tanggal_selesai: '2099-01-10',
        waktu_mulai: '08:00',
        waktu_selesai: '10:00',
        jumlah_peserta: 100,
        tujuan_kegiatan: 'Belajar',
        status: 'DRAFT',
        created_at: '2099-01-01',
      }),
    });
    repo.findCandidateRooms.mockResolvedValue([room(1, 100)]);
    availability.checkRoomConflict.mockResolvedValue(true);
    availability.findRoomAllocations.mockResolvedValue([
      {
        id_ruangan: 1,
        tanggal_mulai: new Date('2099-01-10T08:00:00'),
        tanggal_selesai: new Date('2099-01-10T12:00:00'),
      },
    ]);

    try {
      await service.generate(1, user);
      throw new Error('Expected BusinessException');
    } catch (error) {
      expect(error).toBeInstanceOf(BusinessException);
      if (!(error instanceof BusinessException)) throw error;
      expect(error.code).toBe('NO_PACKAGE_AVAILABLE');
      const body = error.getResponse() as BusinessExceptionResponse;
      expect(body.errors?.[0]).toContain('sedang terpakai');
      expect(body.errors?.[1]).toContain('Saran jadwal alternatif: Room 1');
      expect(body.errors?.[1]).toContain('2099-01-10 12:00–14:00');
    }
    expect(repo.replacePackages).not.toHaveBeenCalled();
  });

  it('marks a package as selected after the availability recheck', async () => {
    const { repo, service } = setup();

    const result = await service.select(1, 1, user);

    expect(repo.markSelected).toHaveBeenCalledWith(1, 1);
    expect(result.message).toBe('Paket dipilih');
  });

  it('rejects selection when stock changed since the recommendation', async () => {
    const { availability, repo, service } = setup();
    availability.availableStock.mockResolvedValue(1);

    await expectBusinessCode(
      service.select(1, 1, user),
      'PACKAGE_UNAVAILABLE',
    );
    expect(repo.markSelected).not.toHaveBeenCalled();
  });

  it('rejects selection when the room is no longer free', async () => {
    const { availability, repo, service } = setup();
    availability.checkRoomConflict.mockResolvedValue(true);

    await expectBusinessCode(
      service.select(1, 1, user),
      'PACKAGE_UNAVAILABLE',
    );
    expect(repo.markSelected).not.toHaveBeenCalled();
  });

  it('rejects a package that does not belong to the FSK', async () => {
    const { repo, service } = setup();
    repo.findById.mockResolvedValue(null);

    await expect(service.select(1, 99, user)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('rejects overlapping generate calls from the same user', async () => {
    let release!: () => void;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    const evaluateCandidates = vi.fn().mockImplementation(async () => {
      await gate;
      return null;
    });
    const { service } = setup({ evaluateCandidates });

    const first = service.generate(1, user);
    await expectBusinessCode(
      service.generate(1, user),
      'RECOMMENDATION_IN_PROGRESS',
    );

    release();
    await first;
    await expect(service.generate(1, user)).resolves.toBeDefined();
  });

  it('rate-limits excessive generate calls per user within 60 seconds', async () => {
    vi.useFakeTimers();
    const { service } = setup();

    for (let i = 0; i < 5; i++) {
      await service.generate(1, user);
    }

    await expectBusinessCode(
      service.generate(1, user),
      'RECOMMENDATION_RATE_LIMITED',
    );

    // Another user has an independent quota
    await expect(
      service.generate(1, { ...user, id: 2 }),
    ).resolves.toBeDefined();

    // Window resets after 60s
    vi.advanceTimersByTime(60_001);
    await expect(service.generate(1, user)).resolves.toBeDefined();
  });
});

afterEach(() => {
  vi.useRealTimers();
});
