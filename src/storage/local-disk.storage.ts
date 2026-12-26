import { Injectable } from '@nestjs/common';
import { promises as fs } from 'fs';
import { dirname, join } from 'path';
import { StorageAdapter, StoredObject } from './storage.adapter';

@Injectable()
export class LocalDiskStorage implements StorageAdapter {
  private readonly rootPath =
    process.env.STORAGE_LOCAL_PATH || join(process.cwd(), 'uploads');
  private readonly publicBaseUrl =
    process.env.STORAGE_PUBLIC_BASE_URL || 'http://127.0.0.1:8080/uploads';

  async save(
    key: string,
    content: Buffer,
    _mimeType: string,
  ): Promise<StoredObject> {
    const filePath = join(this.rootPath, key);
    await fs.mkdir(dirname(filePath), { recursive: true });
    await fs.writeFile(filePath, content);
    return { key, url: this.getUrl(key) };
  }

  async delete(key: string): Promise<void> {
    const filePath = join(this.rootPath, key);
    await fs.rm(filePath, { force: true });
  }

  getUrl(key: string): string {
    return `${this.publicBaseUrl.replace(/\/$/, '')}/${key}`;
  }
}
