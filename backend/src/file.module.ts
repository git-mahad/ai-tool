import { Module } from '@nestjs/common';
import { FileController } from './file.controller';
import { FileService } from './file.service';
import { OpenAIService } from './openai.service';

@Module({
  controllers: [FileController],
  providers: [FileService, OpenAIService],
})
export class FileModule {}
