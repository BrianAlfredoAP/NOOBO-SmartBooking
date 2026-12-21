import { Inject, Injectable } from '@nestjs/common';
import type { Pool, RowDataPacket } from 'mysql2/promise.js';
import { DATABASE_POOL } from '../database/database.constants.js';

const ACTIVE_ALLOCATION = "status_alokasi NOT IN ('RELEASED', 'CANCELLED')";

export interface RoomAllocationSlot {
  id_ruangan: number;
  tanggal_mulai: Date;
  tanggal_selesai: Date;
}

@Injectable()
export class AllocationsRepository {
  constructor(@Inject(DATABASE_POOL) private readonly pool: Pool) {}

  async checkRoomConflict(
    idRuangan: number,
    mulai: Date,
    selesai: Date,
  ): Promise<boolean> {
    const [rows] = await this.pool.execute<RowDataPacket[]>(
      `SELECT 1 FROM alokasi_ruangan
       WHERE id_ruangan = ?
         AND ${ACTIVE_ALLOCATION}
         AND tanggal_mulai < ?
         AND tanggal_selesai > ?
       LIMIT 1`,
      [idRuangan, selesai, mulai],
    );
    return rows.length > 0;
  }

  async availableStock(
    idLogistik: number,
    mulai: Date,
    selesai: Date,
  ): Promise<number> {
    const [rows] = await this.pool.execute<RowDataPacket[]>(
      `SELECT l.stok_total - COALESCE(SUM(a.jumlah_dialokasikan), 0) AS tersedia
       FROM logistik l
       LEFT JOIN alokasi_logistik a
         ON a.id_logistik = l.id_logistik
        AND a.status_alokasi NOT IN ('RELEASED', 'CANCELLED')
        AND a.tanggal_mulai < ?
        AND a.tanggal_selesai > ?
       WHERE l.id_logistik = ?
       GROUP BY l.id_logistik, l.stok_total`,
      [selesai, mulai, idLogistik],
    );
    const row = rows[0];
    return row ? Math.max(0, Number(row.tersedia)) : 0;
  }

  async findRoomAllocations(
    roomIds: number[],
    from: Date,
    to: Date,
  ): Promise<RoomAllocationSlot[]> {
    if (roomIds.length === 0) return [];
    const placeholders = roomIds.map(() => '?').join(', ');
    const [rows] = await this.pool.execute<RowDataPacket[]>(
      `SELECT id_ruangan, tanggal_mulai, tanggal_selesai
       FROM alokasi_ruangan
       WHERE id_ruangan IN (${placeholders})
         AND ${ACTIVE_ALLOCATION}
         AND tanggal_mulai < ?
         AND tanggal_selesai > ?
       ORDER BY tanggal_mulai ASC`,
      [...roomIds, to, from],
    );
    return rows.map((row) => ({
      id_ruangan: Number(row.id_ruangan),
      tanggal_mulai: new Date(row.tanggal_mulai as string | Date),
      tanggal_selesai: new Date(row.tanggal_selesai as string | Date),
    }));
  }
}
