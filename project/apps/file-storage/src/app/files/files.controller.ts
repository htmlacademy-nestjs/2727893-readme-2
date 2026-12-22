import {
  Controller,
  Get,
  Param,
  Post,
  Query,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBody,
  ApiConsumes,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiTags,
} from '@nestjs/swagger';
import { IsIn, IsOptional } from 'class-validator';
import { FilesService, UploadedImage } from './files.service';
import { FileResponseDto } from './files.dto';

class UploadQueryDto {
  @IsOptional() @IsIn(['avatar', 'photo']) kind?: 'avatar' | 'photo';
}

@ApiTags('files')
@Controller('files')
export class FilesController {
  constructor(private readonly files: FilesService) {}
  @Post()
  @UseInterceptors(
    FileInterceptor('file', { limits: { fileSize: 1024 * 1024 } }),
  )
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file'],
      properties: { file: { type: 'string', format: 'binary' } },
    },
  })
  @ApiCreatedResponse({ type: FileResponseDto })
  upload(@UploadedFile() file: UploadedImage, @Query() query: UploadQueryDto) {
    return this.files.upload(file, query.kind);
  }

  @Get(':id/content')
  @ApiOkResponse({ description: 'JPEG or PNG image' })
  @ApiNotFoundResponse({ description: 'File not found' })
  download(@Param('id') id: string) {
    return this.files.download(id);
  }

  @Get(':id')
  @ApiOkResponse({ type: FileResponseDto })
  @ApiNotFoundResponse({ description: 'File not found' })
  getById(@Param('id') id: string) {
    return this.files.getById(id);
  }
}
