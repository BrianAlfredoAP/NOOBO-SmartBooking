import { describe, expect, it, vi } from 'vitest';
import { NotificationsService } from './notifications.service.js';

describe('NotificationsService', () => {
  it('backfills pending loan request notifications before listing for logistics users', async () => {
    const repository = {
      backfillPendingLoanRequestNotifications: vi.fn().mockResolvedValue(undefined),
      findByUser: vi.fn().mockResolvedValue([]),
    };
    const service = new NotificationsService(repository as never);

    await service.list({ id: 3, email: 'logistik@campus.ac.id', role: 'LOGISTIK' });

    expect(repository.backfillPendingLoanRequestNotifications).toHaveBeenCalledOnce();
    expect(repository.findByUser).toHaveBeenCalledWith(3);
  });

  it('does not backfill loan request notifications for other roles', async () => {
    const repository = {
      backfillPendingLoanRequestNotifications: vi.fn(),
      findByUser: vi.fn().mockResolvedValue([]),
    };
    const service = new NotificationsService(repository as never);

    await service.list({ id: 1, email: 'user@campus.ac.id', role: 'PEMINJAM' });

    expect(repository.backfillPendingLoanRequestNotifications).not.toHaveBeenCalled();
    expect(repository.findByUser).toHaveBeenCalledWith(1);
  });

  it('creates a notification for every active user with the requested role', async () => {
    const repository = {
      findActiveUserIdsByRole: vi.fn().mockResolvedValue([3, 5]),
      create: vi.fn()
        .mockResolvedValueOnce(101)
        .mockResolvedValueOnce(102),
    };
    const service = new NotificationsService(repository as never);

    const result = await service.notifyRole('LOGISTIK', {
      id_pengajuan: 10,
      judul: 'Pengajuan baru masuk',
      isi: 'Ada pengajuan baru.',
      kategori: 'Pengajuan',
    });

    expect(repository.findActiveUserIdsByRole).toHaveBeenCalledWith('LOGISTIK');
    expect(repository.create).toHaveBeenNthCalledWith(1, {
      id_user: 3,
      id_pengajuan: 10,
      judul: 'Pengajuan baru masuk',
      isi: 'Ada pengajuan baru.',
      kategori: 'Pengajuan',
    });
    expect(repository.create).toHaveBeenNthCalledWith(2, {
      id_user: 5,
      id_pengajuan: 10,
      judul: 'Pengajuan baru masuk',
      isi: 'Ada pengajuan baru.',
      kategori: 'Pengajuan',
    });
    expect(result).toEqual([101, 102]);
  });

  it('does not create notifications when there are no active users for the role', async () => {
    const repository = {
      findActiveUserIdsByRole: vi.fn().mockResolvedValue([]),
      create: vi.fn(),
    };
    const service = new NotificationsService(repository as never);

    await expect(service.notifyRole('LOGISTIK', {
      judul: 'Pengajuan baru masuk',
      isi: 'Ada pengajuan baru.',
    })).resolves.toEqual([]);

    expect(repository.create).not.toHaveBeenCalled();
  });
});
