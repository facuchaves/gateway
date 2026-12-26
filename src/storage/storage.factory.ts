import { LocalDiskStorage } from './local-disk.storage';
import { StorageAdapter } from './storage.adapter';

export function createStorageAdapter(): StorageAdapter {
  const driver = process.env.STORAGE_DRIVER || 'local';

  if (driver === 'local') {
    return new LocalDiskStorage();
  }

  throw new Error(`Unsupported STORAGE_DRIVER: ${driver}`);
}
