const LAST_BACKUP_KEY = 'untracked-maps.last-backup';

const DAY = /^\d{4}-\d{2}-\d{2}$/u;

const lastBackupRead = (storage: Pick<Storage, 'getItem'>): string | undefined => {
  const day = storage.getItem(LAST_BACKUP_KEY);
  return day !== null && DAY.test(day) ? day : undefined;
};

const lastBackupKept = (storage: Pick<Storage, 'setItem'>, day: string): void => storage.setItem(LAST_BACKUP_KEY, day);

export { lastBackupKept, lastBackupRead };
