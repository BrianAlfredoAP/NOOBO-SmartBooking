import {
  HttpStatus,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import {
  AllocationsRepository,
  type RoomAllocationSlot,
} from '../allocations/allocations.repository.js';
import type { AuthenticatedUser } from '../auth/decorators/current-user.decorator.js';
import { BusinessException } from '../common/exceptions/business.exception.js';
import type { FskRecord } from '../fsk/fsk.repository.js';
import { FskService } from '../fsk/fsk.service.js';
import { Logistik } from '../entities/logistics/logistik.entity.js';
import { Ruangan } from '../entities/logistics/ruangan.entity.js';
import { RecommendationLlmService } from './recommendation-llm.service.js';
import {
  conditionScore,
  contextMatchScore,
  facilityMatchScore,
  matchesFacility,
  scorePackage,
  type PackageScoreInput,
} from './recommendation-scoring.js';
import type { PackageDraft } from './recommendations.repository.js';
import { RecommendationsRepository } from './recommendations.repository.js';

interface LogisticFit {
  item: Logistik;
  jumlah: number;
  tersedia: number;
}

interface RankedDraft {
  draft: PackageDraft;
  room: Ruangan;
  fits: LogisticFit[];
  scoreBase: Omit<PackageScoreInput, 'contextScore'>;
  alternativeDraft?: PackageDraft;
  alternativeScoreBase?: Omit<PackageScoreInput, 'contextScore'>;
}

const MAX_PACKAGES = 3;
const LLM_CANDIDATE_LIMIT = 6;
const CAMPUS_OPEN_HOUR = 7;
const CAMPUS_CLOSE_HOUR = 21;
const USER_RATE_LIMIT_MAX = 5;
const USER_RATE_LIMIT_WINDOW_MS = 60_000;
const USER_RATE_LIMIT_TRACKED_CAP = 1_000;

@Injectable()
export class RecommendationsService {
  private readonly activeUsers = new Set<number>();
  private readonly userRequestLog = new Map<number, number[]>();

  constructor(
    private readonly fskService: FskService,
    private readonly availability: AllocationsRepository,
    private readonly repository: RecommendationsRepository,
    @Optional() private readonly llm?: RecommendationLlmService,
  ) {}

  async generate(fskId: number, user: AuthenticatedUser) {
    if (this.activeUsers.has(user.id)) {
      throw new BusinessException(
        'RECOMMENDATION_IN_PROGRESS',
        'Permintaan rekomendasi sedang diproses, mohon tunggu hingga selesai.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    this.enforceUserRateLimit(user.id);

    this.activeUsers.add(user.id);
    try {
      const record = await this.fskService.findOwned(fskId, user);
      const { drafts, errors } = await this.buildDrafts(record);

      if (drafts.length === 0) {
        throw new BusinessException(
          'NO_PACKAGE_AVAILABLE',
          'Tidak ada paket yang memenuhi kebutuhan pada periode ini',
          HttpStatus.NOT_FOUND,
          errors.length > 0 ? errors : undefined,
        );
      }

      await this.repository.replacePackages(fskId, drafts);
      return {
        message: 'Rekomendasi paket',
        data: await this.repository.findByFsk(fskId),
      };
    } finally {
      this.activeUsers.delete(user.id);
    }
  }

  private enforceUserRateLimit(userId: number): void {
    const now = Date.now();
    const windowStart = now - USER_RATE_LIMIT_WINDOW_MS;
    const recent = (this.userRequestLog.get(userId) ?? []).filter(
      (timestamp) => timestamp > windowStart,
    );

    if (recent.length >= USER_RATE_LIMIT_MAX) {
      this.userRequestLog.set(userId, recent);
      const retryAfterSec = Math.max(
        1,
        Math.ceil((recent[0] + USER_RATE_LIMIT_WINDOW_MS - now) / 1000),
      );
      throw new BusinessException(
        'RECOMMENDATION_RATE_LIMITED',
        `Terlalu banyak permintaan rekomendasi. Coba lagi dalam ${retryAfterSec} detik.`,
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    recent.push(now);
    if (
      this.userRequestLog.size >= USER_RATE_LIMIT_TRACKED_CAP &&
      !this.userRequestLog.has(userId)
    ) {
      const oldestKey = this.userRequestLog.keys().next().value;
      if (oldestKey !== undefined) this.userRequestLog.delete(oldestKey);
    }
    this.userRequestLog.set(userId, recent);
  }

  async list(fskId: number, user: AuthenticatedUser) {
    await this.fskService.findOwned(fskId, user);
    return {
      message: 'Daftar rekomendasi paket',
      data: await this.repository.findByFsk(fskId),
    };
  }

  async select(fskId: number, idPaket: number, user: AuthenticatedUser) {
    const record = await this.fskService.findOwned(fskId, user);
    const pkg = await this.repository.findById(fskId, idPaket);
    if (!pkg) {
      throw new NotFoundException(`Paket ${idPaket} tidak ditemukan`);
    }

    const start = combineDateTime(record.fsk.tanggal_mulai, record.fsk.waktu_mulai);
    const end = combineDateTime(record.fsk.tanggal_selesai, record.fsk.waktu_selesai);
    const errors: string[] = [];

    if (!pkg.ruangan) {
      errors.push('Paket tidak memiliki ruangan');
    } else if (
      await this.availability.checkRoomConflict(
        Number(pkg.ruangan.id_ruangan),
        start,
        end,
      )
    ) {
      errors.push(
        `Ruangan ${String(pkg.ruangan.nama_ruangan)} sudah dipakai pada periode ini`,
      );
    }

    for (const item of pkg.logistik) {
      const jumlah = Number(item.jumlah);
      const tersedia = await this.availability.availableStock(
        Number(item.id_logistik),
        start,
        end,
      );
      if (tersedia < jumlah) {
        errors.push(
          `Stok ${String(item.nama_logistik)} tersedia ${tersedia}, dibutuhkan ${jumlah}`,
        );
      }
    }

    if (errors.length > 0) {
      throw new BusinessException(
        'PACKAGE_UNAVAILABLE',
        'Paket tidak lagi tersedia, jalankan ulang rekomendasi',
        HttpStatus.CONFLICT,
        errors,
      );
    }

    await this.repository.markSelected(fskId, idPaket);
    return {
      message: 'Paket dipilih',
      data: await this.repository.findById(fskId, idPaket),
    };
  }

  private async buildDrafts(
    record: FskRecord,
  ): Promise<{ drafts: PackageDraft[]; errors: string[] }> {
    const { fsk, details } = record;
    const start = combineDateTime(fsk.tanggal_mulai, fsk.waktu_mulai);
    const end = combineDateTime(fsk.tanggal_selesai, fsk.waktu_selesai);
    const contextText = `${fsk.nama_kegiatan}\n${fsk.tujuan_kegiatan}`;

    const roomNeed = details.find(
      (detail) => detail.kategori.toUpperCase() === 'RUANGAN',
    );
    const logisticNeeds = details.filter(
      (detail) => detail.kategori.toUpperCase() === 'LOGISTIK',
    );

    const rooms = await this.repository.findCandidateRooms(
      fsk.jumlah_peserta,
      roomNeed?.jenis_kebutuhan,
    );
    if (rooms.length === 0) {
      return {
        drafts: [],
        errors: [
          roomNeed
            ? `Tidak ada ruangan tipe "${roomNeed.jenis_kebutuhan}" aktif dengan kapasitas minimal ${fsk.jumlah_peserta} peserta`
            : `Tidak ada ruangan aktif dengan kapasitas minimal ${fsk.jumlah_peserta} peserta`,
        ],
      };
    }

    const freeRooms: Ruangan[] = [];
    for (const room of rooms) {
      if (await this.availability.checkRoomConflict(room.id_ruangan, start, end)) {
        continue;
      }
      freeRooms.push(room);
    }

    if (freeRooms.length === 0) {
      const errors = [
        'Semua ruangan yang memenuhi kapasitas sedang terpakai pada jadwal yang diminta',
      ];
      if (typeof this.availability.findRoomAllocations === 'function') {
        const allocations = await this.availability.findRoomAllocations(
          rooms.map((room) => room.id_ruangan),
          dayAtHour(start, 0, CAMPUS_OPEN_HOUR),
          dayAtHour(start, 1, CAMPUS_CLOSE_HOUR),
        );
        const suggestion = suggestAlternativeSlot(rooms, allocations, start, end);
        if (suggestion) errors.push(suggestion);
      }
      return { drafts: [], errors };
    }

    const stockCache = new Map<number, number>();
    const logisticPools: Array<{
      jenisKebutuhan: string;
      jumlah: number;
      candidates: Array<{ item: Logistik; tersedia: number }>;
    }> = [];

    for (const need of logisticNeeds) {
      const items = await this.repository.findLogisticCandidates(
        need.jenis_kebutuhan,
        need.jumlah,
      );
      const candidates: Array<{ item: Logistik; tersedia: number }> = [];
      for (const item of items) {
        let tersedia = stockCache.get(item.id_logistik);
        if (tersedia === undefined) {
          tersedia = await this.availability.availableStock(
            item.id_logistik,
            start,
            end,
          );
          stockCache.set(item.id_logistik, tersedia);
        }
        candidates.push({ item, tersedia });
      }
      logisticPools.push({
        jenisKebutuhan: need.jenis_kebutuhan,
        jumlah: need.jumlah,
        candidates,
      });
    }

    const shortages = new Map<string, { needed: number; maxAvailable: number }>();
    const requestedTerms = logisticNeeds.map((need) => need.jenis_kebutuhan);
    const ranked: RankedDraft[] = [];

    for (const room of freeRooms) {
      const fits: LogisticFit[] = [];
      const altFits: LogisticFit[] = [];
      const coveredByRoom: string[] = [];
      let hasAlternative = false;
      let feasible = true;

      for (const pool of logisticPools) {
        const covered = matchesFacility(room.fasilitas, pool.jenisKebutuhan);
        const remaining = covered ? Math.max(0, pool.jumlah - 1) : pool.jumlah;
        if (covered) coveredByRoom.push(pool.jenisKebutuhan);
        if (remaining === 0) continue;

        const sufficient = pool.candidates
          .filter((entry) => entry.tersedia >= remaining)
          .sort(
            (a, b) =>
              a.tersedia - b.tersedia ||
              conditionScore(b.item.kondisi_fasilitas) -
                conditionScore(a.item.kondisi_fasilitas),
          );

        if (sufficient.length === 0) {
          const maxAvailable =
            pool.candidates.length === 0
              ? -1
              : Math.max(...pool.candidates.map((entry) => entry.tersedia));
          const prev = shortages.get(pool.jenisKebutuhan);
          if (!prev || maxAvailable > prev.maxAvailable) {
            shortages.set(pool.jenisKebutuhan, {
              needed: remaining,
              maxAvailable,
            });
          }
          feasible = false;
          break;
        }

        const primary = sufficient[0];
        const runnerUp = sufficient[1] ?? primary;
        if (sufficient.length > 1) hasAlternative = true;
        fits.push({
          item: primary.item,
          jumlah: remaining,
          tersedia: primary.tersedia,
        });
        altFits.push({
          item: runnerUp.item,
          jumlah: remaining,
          tersedia: runnerUp.tersedia,
        });
      }

      if (!feasible) continue;

      const ctx = contextMatchScore(contextText, room);
      const fac = facilityMatchScore(room.fasilitas, requestedTerms, contextText);
      const makeScoreBase = (
        bundle: LogisticFit[],
      ): Omit<PackageScoreInput, 'contextScore'> => ({
        jumlah_peserta: fsk.jumlah_peserta,
        kapasitas: room.kapasitas,
        kondisi: [
          room.kondisi_fasilitas,
          ...bundle.map((fit) => fit.item.kondisi_fasilitas),
        ],
        stock: bundle.map((fit) => ({
          jumlah: fit.jumlah,
          tersedia: fit.tersedia,
        })),
        facilityScore: fac.score,
      });
      const makeDraft = (
        name: string,
        bundle: LogisticFit[],
        scoreBase: Omit<PackageScoreInput, 'contextScore'>,
      ): PackageDraft => ({
        nama_paket: name,
        skor: scorePackage({ ...scoreBase, contextScore: ctx.score }),
        alasan: buildReason({
          room,
          jumlahPeserta: fsk.jumlah_peserta,
          fits: bundle,
          contextMatched: ctx.matched,
          coveredByRoom,
          matchedFacilities: fac.matchedFacilities,
        }),
        snapshot: {
          fsk: fsk.viewDetail(),
          ruangan: room.viewDetail(),
          logistik: bundle.map((fit) => ({
            ...(fit.item.viewDetail() as Record<string, unknown>),
            jumlah: fit.jumlah,
            stok_tersedia: fit.tersedia,
          })),
        },
        id_ruangan: room.id_ruangan,
        logistik: bundle.map((fit) => ({
          id_logistik: fit.item.id_logistik,
          jumlah: fit.jumlah,
        })),
      });

      const primaryScoreBase = makeScoreBase(fits);
      const altScoreBase = hasAlternative ? makeScoreBase(altFits) : undefined;
      ranked.push({
        room,
        fits,
        scoreBase: primaryScoreBase,
        draft: makeDraft(`Paket ${room.nama_ruangan}`, fits, primaryScoreBase),
        alternativeDraft:
          hasAlternative && altScoreBase
            ? makeDraft(
                `Paket ${room.nama_ruangan} (Alternatif Logistik)`,
                altFits,
                altScoreBase,
              )
            : undefined,
        alternativeScoreBase: altScoreBase,
      });
    }

    if (ranked.length === 0) {
      const errors = [...shortages.entries()].map(([name, info]) =>
        info.maxAvailable < 0
          ? `Logistik ${name} tidak ditemukan di katalog aktif`
          : `Stok ${name} tidak mencukupi: dibutuhkan ${info.needed}, tersedia maksimal ${info.maxAvailable}`,
      );
      return { drafts: [], errors };
    }

    if (this.llm) {
      const topForLlm = [...ranked]
        .sort((a, b) => b.draft.skor - a.draft.skor)
        .slice(0, LLM_CANDIDATE_LIMIT);
      const evaluations = await this.llm.evaluateCandidates({
        fsk: {
          nama_kegiatan: fsk.nama_kegiatan,
          tujuan_kegiatan: fsk.tujuan_kegiatan,
          jumlah_peserta: fsk.jumlah_peserta,
          waktu_mulai: fsk.waktu_mulai,
          waktu_selesai: fsk.waktu_selesai,
          kebutuhan_logistik: logisticNeeds.map((need) => ({
            jenis_kebutuhan: need.jenis_kebutuhan,
            jumlah: need.jumlah,
          })),
        },
        candidates: topForLlm.map((entry, index) => ({
          candidate_index: index,
          nama_paket: entry.draft.nama_paket,
          skor_sistem: entry.draft.skor,
          ruangan: {
            nama_ruangan: entry.room.nama_ruangan,
            jenis: entry.room.jenis,
            lokasi: entry.room.lokasi,
            kapasitas: entry.room.kapasitas,
            kondisi_fasilitas: entry.room.kondisi_fasilitas,
            fasilitas: entry.room.fasilitas,
            deskripsi: entry.room.deskripsi,
          },
          logistik: entry.fits.map((fit) => ({
            nama_logistik: fit.item.nama_logistik,
            jumlah: fit.jumlah,
            stok_tersedia: fit.tersedia,
          })),
          alasan_sistem: entry.draft.alasan,
        })),
      });

      if (evaluations) {
        topForLlm.forEach((entry, index) => {
          const evalResult = evaluations.get(index);
          if (!evalResult) return;
          entry.draft.skor = scorePackage({
            ...entry.scoreBase,
            contextScore: evalResult.contextScore,
          });
          if (evalResult.alasan) {
            entry.draft.alasan = evalResult.alasan;
          }
          if (entry.alternativeDraft && entry.alternativeScoreBase) {
            entry.alternativeDraft.skor = scorePackage({
              ...entry.alternativeScoreBase,
              contextScore: evalResult.contextScore,
            });
          }
        });
      }
    }

    return { drafts: selectDiverseDrafts(ranked), errors: [] };
  }
}

function selectDiverseDrafts(ranked: RankedDraft[]): PackageDraft[] {
  const sorted = [...ranked].sort((a, b) => b.draft.skor - a.draft.skor);

  if (sorted.length === 1) {
    const only = sorted[0];
    return only.alternativeDraft
      ? [only.draft, only.alternativeDraft]
      : [only.draft];
  }

  if (sorted.length <= MAX_PACKAGES) {
    return sorted.map((entry) => entry.draft);
  }

  const picked: RankedDraft[] = [sorted[0]];
  const seenJenis = new Set([sorted[0].room.jenis.toLowerCase()]);

  for (const entry of sorted.slice(1)) {
    if (picked.length >= MAX_PACKAGES) break;
    const jenis = entry.room.jenis.toLowerCase();
    if (!seenJenis.has(jenis)) {
      picked.push(entry);
      seenJenis.add(jenis);
    }
  }

  for (const entry of sorted.slice(1)) {
    if (picked.length >= MAX_PACKAGES) break;
    if (!picked.includes(entry)) picked.push(entry);
  }

  return picked
    .map((entry) => entry.draft)
    .sort((a, b) => b.skor - a.skor);
}

function suggestAlternativeSlot(
  rooms: Ruangan[],
  allocations: RoomAllocationSlot[],
  start: Date,
  end: Date,
): string | null {
  if (allocations.length === 0) return null;
  const durationMs = end.getTime() - start.getTime();
  const maxDayMs = (CAMPUS_CLOSE_HOUR - CAMPUS_OPEN_HOUR) * 3_600_000;
  if (durationMs <= 0 || durationMs > maxDayMs) return null;

  for (const dayOffset of [0, 1]) {
    const dayOpen = dayAtHour(start, dayOffset, CAMPUS_OPEN_HOUR).getTime();
    const dayClose = dayAtHour(start, dayOffset, CAMPUS_CLOSE_HOUR).getTime();
    const preferred = new Date(start);
    preferred.setDate(preferred.getDate() + dayOffset);
    const preferredMs = preferred.getTime();
    let best: {
      roomName: string;
      slotStart: Date;
      slotEnd: Date;
      distance: number;
    } | null = null;

    for (const room of rooms) {
      const busy = allocations
        .filter(
          (slot) =>
            slot.id_ruangan === room.id_ruangan &&
            slot.tanggal_mulai.getTime() < dayClose &&
            slot.tanggal_selesai.getTime() > dayOpen,
        )
        .sort((a, b) => a.tanggal_mulai.getTime() - b.tanggal_mulai.getTime());

      const gaps: Array<[number, number]> = [];
      let cursor = dayOpen;
      for (const slot of busy) {
        gaps.push([cursor, slot.tanggal_mulai.getTime()]);
        cursor = Math.max(cursor, slot.tanggal_selesai.getTime());
      }
      gaps.push([cursor, dayClose]);

      for (const [gapStart, gapEnd] of gaps) {
        if (gapEnd - gapStart < durationMs) continue;
        const candidateStart =
          preferredMs >= gapStart && preferredMs + durationMs <= gapEnd
            ? preferredMs
            : gapStart;
        const candidateEnd = candidateStart + durationMs;
        if (candidateStart < end.getTime() && candidateEnd > start.getTime()) {
          continue;
        }
        const distance = Math.abs(candidateStart - start.getTime());
        if (!best || distance < best.distance) {
          best = {
            roomName: room.nama_ruangan,
            slotStart: new Date(candidateStart),
            slotEnd: new Date(candidateEnd),
            distance,
          };
        }
      }
    }

    if (best) {
      const datePart = [
        best.slotStart.getFullYear(),
        String(best.slotStart.getMonth() + 1).padStart(2, '0'),
        String(best.slotStart.getDate()).padStart(2, '0'),
      ].join('-');
      const startTime = `${String(best.slotStart.getHours()).padStart(2, '0')}:${String(best.slotStart.getMinutes()).padStart(2, '0')}`;
      const endTime = `${String(best.slotEnd.getHours()).padStart(2, '0')}:${String(best.slotEnd.getMinutes()).padStart(2, '0')}`;
      return `Saran jadwal alternatif: ${best.roomName} tersedia pada ${datePart} ${startTime}–${endTime}`;
    }
  }

  return null;
}

function dayAtHour(base: Date, dayOffset: number, hour: number): Date {
  const date = new Date(base);
  date.setDate(date.getDate() + dayOffset);
  date.setHours(hour, 0, 0, 0);
  return date;
}

function combineDateTime(date: Date, time: string): Date {
  const [hours, minutes] = time.split(':').map(Number);
  const combined = new Date(date);
  combined.setHours(hours || 0, minutes || 0, 0, 0);
  return combined;
}

function buildReason(input: {
  room: Ruangan;
  jumlahPeserta: number;
  fits: LogisticFit[];
  contextMatched: boolean;
  coveredByRoom: string[];
  matchedFacilities: string[];
}): string {
  const parts = [
    `Kapasitas ${input.room.kapasitas} untuk ${input.jumlahPeserta} peserta`,
    `Kondisi ruangan ${input.room.kondisi_fasilitas}`,
  ];

  if (input.contextMatched) {
    parts.push(`Jenis ${input.room.jenis} sesuai konteks kegiatan`);
  }
  if (input.coveredByRoom.length > 0) {
    parts.push(
      `Fasilitas bawaan ruangan mencakup ${input.coveredByRoom.join(', ')}`,
    );
  } else if (input.matchedFacilities.length > 0) {
    parts.push(
      `Fasilitas bawaan relevan: ${input.matchedFacilities.join(', ')}`,
    );
  }

  for (const fit of input.fits) {
    parts.push(
      `Stok ${fit.item.nama_logistik} ${fit.tersedia} tersedia untuk kebutuhan ${fit.jumlah}`,
    );
  }
  if (input.fits.length === 0 && input.coveredByRoom.length === 0) {
    parts.push('Tidak ada kebutuhan logistik tambahan');
  }

  return parts.join('; ');
}
