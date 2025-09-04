import { Controller, Post, Get, Delete, Body, Param, UploadedFile, UseInterceptors, BadRequestException, NotFoundException } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { FileService } from './file.service';
import type { CreateFileDto, FileRecord } from './file.service';
import { OpenAIService } from './openai.service';
import type { QARequest, QAResponse } from './openai.service';
import pdfParse from 'pdf-parse';
import * as fs from 'fs';
import * as path from 'path';

@Controller('files')
export class FileController {
  constructor(
    private readonly fileService: FileService,
    private readonly openaiService: OpenAIService
  ) {}

  @Post('upload')
  @UseInterceptors(FileInterceptor('file', {
    fileFilter: (req, file, cb) => {
      const name = (file.originalname || '').toLowerCase();
      const mimetype = (file.mimetype || '').toLowerCase();
      const isPdf = mimetype === 'application/pdf' || name.endsWith('.pdf');
      const isTxt = mimetype === 'text/plain' || name.endsWith('.txt');
      if (isPdf || isTxt) return cb(null, true);
      return cb(null, false);
    }
  }))
  async uploadFile(@UploadedFile() file: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException('No file uploaded');
    }
    const MAX_SIZE = 2 * 1024 * 1024; // 2MB
    if (file.size > MAX_SIZE) {
      throw new BadRequestException('File too large. Max size is 2MB.');
    }
    const allowedTypes = ['application/pdf', 'text/plain'];
    const isPdf = file.mimetype === 'application/pdf' || file.originalname.toLowerCase().endsWith('.pdf');
    const isTxt = file.mimetype === 'text/plain' || file.originalname.toLowerCase().endsWith('.txt');
    if (!(isPdf || isTxt)) {
      throw new BadRequestException('Only PDF and TXT files are allowed');
    }
    let text = '';
    if (isPdf) {
      try {
        const data = await pdfParse(file.buffer);
        text = data.text;
      } catch (err: any) {
        console.error('PDF parse error:', err);
        throw new BadRequestException(`Failed to extract text from PDF: ${err?.message || 'parse error'}`);
      }
    } else if (isTxt) {
      text = file.buffer.toString('utf-8');
    }
    if (!text) {
      throw new BadRequestException('Failed to extract text from file');
    }
    // Persist raw file alongside record
    let filePath: string | undefined = undefined;
    try {
      const dbDir = path.resolve(process.cwd(), 'db');
      const filesDir = path.join(dbDir, 'files');
      if (!fs.existsSync(filesDir)) fs.mkdirSync(filesDir, { recursive: true });
      const extension = isPdf ? '.pdf' : '.txt';
      const tempId = `tmp_${Date.now()}`;
      filePath = path.join(filesDir, `${tempId}${extension}`);
      fs.writeFileSync(filePath, file.buffer);
    } catch (err) {
      console.error('Failed to persist uploaded raw file:', err);
    }

    const fileRecord = this.fileService.storeFile({
      name: file.originalname,
      size: file.size,
      type: isPdf ? 'application/pdf' : 'text/plain',
      extractedText: text,
      filePath
    });
    
    return {
      success: true,
      file: {
        id: fileRecord.id,
        name: fileRecord.name,
        size: fileRecord.size,
        type: fileRecord.type,
        uploadDate: fileRecord.uploadDate
      }
    };
  }

  @Post('store')
  async storeExtractedFile(@Body() fileData: CreateFileDto & { fileBase64?: string }): Promise<{ success: boolean; file: Omit<FileRecord, 'extractedText'> }> {
    if (!fileData.extractedText || !fileData.name) {
      throw new BadRequestException('File name and extracted text are required');
    }
    const MAX_SIZE = 2 * 1024 * 1024; // 2MB
    if (typeof fileData.size === 'number' && fileData.size > MAX_SIZE) {
      throw new BadRequestException('File too large. Max size is 2MB.');
    }
    let filePath: string | undefined = undefined;

    if (fileData.fileBase64) {
      try {
        const dbDir = path.resolve(process.cwd(), 'db');
        const filesDir = path.join(dbDir, 'files');
        if (!fs.existsSync(filesDir)) {
          fs.mkdirSync(filesDir, { recursive: true });
        }
        const extension = fileData.type === 'application/pdf' ? '.pdf' : fileData.type === 'text/plain' ? '.txt' : '';
        const tempId = `tmp_${Date.now()}`;
        filePath = path.join(filesDir, `${tempId}${extension}`);
        const buffer = Buffer.from(fileData.fileBase64, 'base64');
        fs.writeFileSync(filePath, buffer);
      } catch (err) {
        console.error('Failed to persist raw file:', err);
      }
    }

    const fileRecord = this.fileService.storeFile({
      name: fileData.name,
      size: fileData.size,
      type: fileData.type,
      extractedText: fileData.extractedText,
      filePath
    });
    
    return {
      success: true,
      file: {
        id: fileRecord.id,
        name: fileRecord.name,
        size: fileRecord.size,
        type: fileRecord.type,
        uploadDate: fileRecord.uploadDate
      }
    };
  }

  @Get()
  getAllFiles(): FileRecord[] {
    return this.fileService.getAllFiles();
  }

  @Get(':id')
  getFile(@Param('id') id: string): FileRecord {
    const file = this.fileService.getFile(id);
    if (!file) {
      throw new NotFoundException('File not found');
    }
    return file;
  }

  @Delete(':id')
  deleteFile(@Param('id') id: string): { success: boolean } {
    const deleted = this.fileService.deleteFile(id);
    if (!deleted) {
      throw new NotFoundException('File not found');
    }
    return { success: true };
  }

  @Post('ask')
  async askQuestion(@Body() request: QARequest): Promise<QAResponse> {
    if (!request.question || !request.fileId) {
      throw new BadRequestException('Question and fileId are required');
    }

    const file = this.fileService.getFile(request.fileId);
    if (!file) {
      throw new NotFoundException('File not found');
    }

    if (!file.extractedText) {
      throw new BadRequestException('No text content available for this file');
    }

    try {
      const response = await this.openaiService.answerQuestion(
        request.question,
        file.extractedText
      );
      return response;
    } catch (error) {
      console.error('Q&A error:', error);
      throw new BadRequestException('Failed to process question');
    }
  }
}
