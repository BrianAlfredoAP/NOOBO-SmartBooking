import { describe, expect, it } from 'vitest';
import {
  capacityScore,
  conditionScore,
  contextMatchScore,
  facilityMatchScore,
  matchesFacility,
  scorePackage,
  stockScore,
} from './recommendation-scoring.js';

describe('Recommendation scoring', () => {
  it('scores capacity by how close it is to the participant count and rejects insufficient rooms', () => {
    expect(capacityScore(100, 100)).toBe(100);
    expect(capacityScore(100, 200)).toBe(50);
    expect(capacityScore(100, 50)).toBe(0);
    expect(capacityScore(100, 0)).toBe(0);
  });

  it('scores stock by how tightly it fits the requested quantity and rejects insufficient stock', () => {
    expect(stockScore({ jumlah: 2, tersedia: 2 })).toBe(100);
    expect(stockScore({ jumlah: 2, tersedia: 4 })).toBe(50);
    expect(stockScore({ jumlah: 5, tersedia: 2 })).toBe(0);
    expect(stockScore({ jumlah: 2, tersedia: 0 })).toBe(0);
    expect(stockScore({ jumlah: 0, tersedia: 0 })).toBe(100);
  });

  it('maps facility condition to a stable score', () => {
    expect(conditionScore('Sangat Baik')).toBe(100);
    expect(conditionScore('Baik')).toBe(85);
    expect(conditionScore('Cukup')).toBe(70);
    expect(conditionScore('Rusak')).toBe(0);
    expect(conditionScore('Tidak Diketahui')).toBe(60);
  });

  it('scores room context match from event title and purpose', () => {
    const lab = { jenis: 'Laboratorium', nama_ruangan: 'Lab Komputer Terpadu' };
    const rapat = { jenis: 'Ruang Rapat', nama_ruangan: 'Ruang Rapat UKM' };

    expect(
      contextMatchScore('Pelatihan Coding Python untuk mahasiswa', lab),
    ).toEqual({ score: 100, matched: true });
    expect(
      contextMatchScore('Pelatihan Coding Python untuk mahasiswa', rapat),
    ).toEqual({ score: 30, matched: false });
    expect(contextMatchScore('Kegiatan Himpunan', rapat)).toEqual({
      score: 70,
      matched: false,
    });
  });

  it('matches built-in room facilities without false substring positives', () => {
    expect(matchesFacility(['Proyektor LCD', 'AC'], 'Proyektor Epson')).toBe(
      true,
    );
    expect(matchesFacility(['AC'], 'Butuh AC sentral')).toBe(true);
    expect(matchesFacility(['AC'], 'Acara tahunan')).toBe(false);

    expect(
      facilityMatchScore(
        ['Proyektor LCD', 'Papan Tulis'],
        ['Proyektor'],
        'Kebutuhan lain: papan tulis portabel',
      ),
    ).toEqual({
      score: 100,
      matchedFacilities: ['Proyektor LCD', 'Papan Tulis'],
    });
  });

  it('combines capacity, stock, context, condition and facility with fixed weights', () => {
    expect(
      scorePackage({
        jumlah_peserta: 100,
        kapasitas: 100,
        kondisi: ['Sangat Baik', 'Baik'],
        stock: [{ jumlah: 2, tersedia: 2 }],
        contextScore: 100,
        facilityScore: 100,
      }),
    ).toBe(99.25);

    expect(
      scorePackage({
        jumlah_peserta: 100,
        kapasitas: 200,
        kondisi: ['Baik', 'Baik'],
        stock: [{ jumlah: 2, tersedia: 4 }],
        contextScore: 30,
        facilityScore: 50,
      }),
    ).toBe(49.5);
  });

  it('gives full marks when all dimensions score 100', () => {
    expect(
      scorePackage({
        jumlah_peserta: 50,
        kapasitas: 50,
        kondisi: [],
        stock: [],
        contextScore: 100,
        facilityScore: 100,
      }),
    ).toBe(100);
  });
});
