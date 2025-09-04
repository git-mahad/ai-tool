import { Injectable } from '@nestjs/common';
import { v4 as uuidv4 } from 'uuid';
import * as fs from 'fs';
import * as path from 'path';

export interface FileRecord {
  id: string;
  name: string;
  size: number;
  type: string;
  uploadDate: Date;
  extractedText: string;
  filePath?: string;
}

export interface CreateFileDto {
  name: string;
  size: number;
  type: string;
  extractedText: string;
  filePath?: string;
}

@Injectable()
export class FileService {
  private files: Map<string, FileRecord> = new Map();
  private dbDir: string;
  private dbFilePath: string;

  constructor() {
    this.dbDir = path.resolve(process.cwd(), 'db');
    this.dbFilePath = path.join(this.dbDir, 'files.json');
    this.ensureDb();
    this.loadDb();
  }

  private ensureDb(): void {
    try {
      if (!fs.existsSync(this.dbDir)) {
        fs.mkdirSync(this.dbDir, { recursive: true });
      }
      if (!fs.existsSync(this.dbFilePath)) {
        fs.writeFileSync(this.dbFilePath, JSON.stringify({ files: [] }, null, 2), 'utf-8');
      }
    } catch (error) {
      console.error('Failed to initialize DB directory:', error);
    }
  }

  private loadDb(): void {
    try {
      const raw = fs.readFileSync(this.dbFilePath, 'utf-8');
      const data = JSON.parse(raw) as { files: (Omit<FileRecord, 'uploadDate'> & { uploadDate: string })[] };
      const records: FileRecord[] = (data.files || []).map(f => ({
        ...f,
        uploadDate: new Date(f.uploadDate)
      }));
      this.files = new Map(records.map(r => [r.id, r]));
    } catch (error) {
      console.error('Failed to load DB. Starting with empty store.', error);
      this.files = new Map();
    }
  }

  private persistDb(): void {
    try {
      const data = {
        files: Array.from(this.files.values()).map(f => ({
          ...f,
          uploadDate: f.uploadDate.toISOString()
        }))
      };
      fs.writeFileSync(this.dbFilePath, JSON.stringify(data, null, 2), 'utf-8');
    } catch (error) {
      console.error('Failed to persist DB:', error);
    }
  }

  storeFile(fileData: CreateFileDto): FileRecord {
    const fileRecord: FileRecord = {
      id: uuidv4(),
      name: fileData.name,
      size: fileData.size,
      type: fileData.type,
      uploadDate: new Date(),
      extractedText: fileData.extractedText,
      filePath: fileData.filePath
    };
    
    this.files.set(fileRecord.id, fileRecord);
    this.persistDb();
    return fileRecord;
  }

  getFile(fileId: string): FileRecord | undefined {
    return this.files.get(fileId);
  }

  getAllFiles(): FileRecord[] {
    return Array.from(this.files.values());
  }

  deleteFile(fileId: string): boolean {
    const record = this.files.get(fileId);
    const deleted = this.files.delete(fileId);
    if (deleted) {
      this.persistDb();
      if (record?.filePath) {
        try {
          if (fs.existsSync(record.filePath)) {
            fs.unlinkSync(record.filePath);
          }
        } catch {
          // ignore file deletion errors
        }
      }
    }
    return deleted;
  }

  storeFileContent(content: string): string {
    const fileRecord = this.storeFile({
      name: 'unknown',
      size: 0,
      type: 'unknown',
      extractedText: content
    });
    return fileRecord.id;
  }

  getFileContent(fileId: string): string | undefined {
    const file = this.getFile(fileId);
    return file?.extractedText;
  }
}
