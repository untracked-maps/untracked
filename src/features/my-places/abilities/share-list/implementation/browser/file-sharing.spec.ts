import { firstValueFrom, ReplaySubject } from 'rxjs';
import { describe, expect, it } from 'vitest';
import { type FileShared, fileSharing } from './file-sharing';

const FILE = new File(['{}'], 'untracked-maps-mes-lieux-2026-12-06.json', { type: 'application/json' });

const sharedBy = (device: Parameters<typeof fileSharing>[0]): Promise<FileShared> =>
  firstValueFrom(fileSharing(device)(FILE, 'Sauvegarde de Mes lieux'));

const DEVICE = { canShare: (): boolean => true, share: (): Promise<void> => Promise.resolve() };

describe('sharing the file of a backup', () => {
  it('gives the file and its title to the share menu', async () => {
    const given = new ReplaySubject<ShareData>(1);
    await sharedBy({ ...DEVICE, share: (data) => Promise.resolve(given.next(data)) });
    expect(await firstValueFrom(given)).toStrictEqual({ files: [FILE], title: 'Sauvegarde de Mes lieux' });
  });

  it('tells the file was shared', async () => {
    expect(await sharedBy(DEVICE)).toBe('shared');
  });

  it('tells the visitor closed the share menu', async () => {
    expect(await sharedBy({ ...DEVICE, share: () => Promise.reject(new DOMException('Closed', 'AbortError')) })).toBe(
      'cancelled'
    );
  });

  it('tells the share menu refused the file', async () => {
    expect(await sharedBy({ ...DEVICE, share: () => Promise.reject(new DOMException('No gesture', 'NotAllowedError')) })).toBe(
      'refused'
    );
  });

  it('tells a failure that is not of the share menu as a refusal', async () => {
    expect(await sharedBy({ ...DEVICE, share: () => Promise.reject(new Error('Gone')) })).toBe('refused');
  });

  it('is refused by a device that cannot share files', async () => {
    expect(await sharedBy({ ...DEVICE, canShare: () => false })).toBe('refused');
  });

  it('is refused by a device that cannot tell what it shares', async () => {
    expect(await sharedBy({ share: DEVICE.share })).toBe('refused');
  });

  it('is refused by a device without a share menu', async () => {
    expect(await sharedBy({ canShare: DEVICE.canShare })).toBe('refused');
  });

  it('is refused without a device', async () => {
    expect(await sharedBy(undefined)).toBe('refused');
  });
});
