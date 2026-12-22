import { Inject, Injectable } from '@nestjs/common';
import type { Pool, ResultSetHeader, RowDataPacket } from 'mysql2/promise.js';
import { DATABASE_POOL } from '../database/database.constants.js';
import { Notifikasi } from '../entities/core/notifikasi.entity.js';

const REQUEST_NOTIFICATION_STATUSES = [
  'WAITING_PEMBINA',
  'WAITING_LOGISTIK',
  'REVISION_LOGISTIK',
] as const;

export interface CreateNotifikasiInput {
  id_user: number;
  id_pengajuan?: number | null;
  judul: string;
  isi: string;
  kategori?: string;
}

@Injectable()
export class NotificationsRepository {
  constructor(@Inject(DATABASE_POOL) private readonly pool: Pool) {}

  async findByUser(idUser: number): Promise<Notifikasi[]> {
    const [rows] = await this.pool.execute<RowDataPacket[]>(
      `SELECT * FROM notifikasi
       WHERE id_user = ?
       ORDER BY dibuat_pada DESC, id_notifikasi DESC`,
      [idUser],
    );
    return rows.map((row) => Notifikasi.fromRow(row));
  }

  async findActiveUserIdsByRole(role: string): Promise<number[]> {
    const [rows] = await this.pool.execute<RowDataPacket[]>(
      `SELECT u.id_user
       FROM users u
       JOIN roles r ON r.id = u.role_id
       WHERE r.name = ? AND u.status_aktif = TRUE`,
      [role],
    );
    return rows.map((row) => Number(row.id_user));
  }

  async backfillPendingLoanRequestNotifications(): Promise<void> {
    const statusPlaceholders = REQUEST_NOTIFICATION_STATUSES.map(() => '?').join(', ');
    await this.pool.execute(
      `INSERT INTO notifikasi (id_user, id_pengajuan, judul, isi, kategori)
       SELECT recipient.id_user, p.id_pengajuan, 'Pengajuan baru masuk',
              CONCAT(
                'Pengajuan ', p.nomor_pengajuan, ' dari ', borrower.nama,
                ' telah dikirim dan menunggu persetujuan Pembina.'
              ),
              'Pengajuan'
       FROM users recipient
       JOIN roles recipient_role ON recipient_role.id = recipient.role_id
       JOIN pengajuan_peminjaman p
         ON p.status IN (${statusPlaceholders})
       JOIN spesifikasi_kebutuhan sk ON sk.id_fsk = p.id_fsk
       JOIN users borrower ON borrower.id_user = sk.id_user
       WHERE recipient_role.name = 'LOGISTIK'
         AND recipient.status_aktif = TRUE
         AND NOT EXISTS (
           SELECT 1
           FROM notifikasi existing
           WHERE existing.id_user = recipient.id_user
             AND existing.id_pengajuan = p.id_pengajuan
             AND existing.kategori = 'Pengajuan'
         )`,
      [...REQUEST_NOTIFICATION_STATUSES],
    );
  }

  async create(input: CreateNotifikasiInput): Promise<number> {
    const [result] = await this.pool.execute<ResultSetHeader>(
      `INSERT INTO notifikasi (id_user, id_pengajuan, judul, isi, kategori)
       VALUES (?, ?, ?, ?, ?)`,
      [
        input.id_user,
        input.id_pengajuan ?? null,
        input.judul,
        input.isi,
        input.kategori ?? 'Pengajuan',
      ],
    );
    return result.insertId;
  }

  async markRead(id: number, idUser: number): Promise<boolean> {
    const [result] = await this.pool.execute<ResultSetHeader>(
      'UPDATE notifikasi SET sudah_dibaca = TRUE WHERE id_notifikasi = ? AND id_user = ?',
      [id, idUser],
    );
    return result.affectedRows > 0;
  }

  async markAllRead(idUser: number): Promise<number> {
    const [result] = await this.pool.execute<ResultSetHeader>(
      'UPDATE notifikasi SET sudah_dibaca = TRUE WHERE id_user = ? AND sudah_dibaca = FALSE',
      [idUser],
    );
    return result.affectedRows;
  }
}
