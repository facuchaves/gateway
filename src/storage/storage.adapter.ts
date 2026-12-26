export const STORAGE_ADAPTER = 'STORAGE_ADAPTER';

export interface StoredObject {
  key: string;
  url: string;
}

export interface StorageAdapter {
  save(key: string, content: Buffer, mimeType: string): Promise<StoredObject>;
  delete(key: string): Promise<void>;
  getUrl(key: string): string;
}
