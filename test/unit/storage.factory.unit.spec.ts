import { createStorageAdapter } from '../../src/storage/storage.factory';
import { LocalDiskStorage } from '../../src/storage/local-disk.storage';

describe('Storage factory (unit)', () => {
  const originalDriver = process.env.STORAGE_DRIVER;

  afterEach(() => {
    if (originalDriver === undefined) {
      delete process.env.STORAGE_DRIVER;
    } else {
      process.env.STORAGE_DRIVER = originalDriver;
    }
  });

  it('should create local disk storage by default', () => {
    delete process.env.STORAGE_DRIVER;

    expect(createStorageAdapter()).toBeInstanceOf(LocalDiskStorage);
  });

  it('should reject an unsupported driver', () => {
    process.env.STORAGE_DRIVER = 's3';

    expect(() => createStorageAdapter()).toThrow(
      'Unsupported STORAGE_DRIVER: s3',
    );
  });
});
