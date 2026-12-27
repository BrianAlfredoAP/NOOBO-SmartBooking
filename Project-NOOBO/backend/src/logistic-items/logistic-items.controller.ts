import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';
import { randomUUID } from 'node:crypto';
import { rename } from 'node:fs/promises';
import { resolve } from 'node:path';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { INVENTORY_PHOTO_STORAGE_DIR, INVENTORY_PHOTO_URL_PREFIX } from '../common/photo-storage.js';
import {
  CreateLogisticItemDto,
  LogisticItemQueryDto,
  UpdateLogisticItemDto,
} from './dto/logistic-item.dto.js';
import { LogisticItemsService } from './logistic-items.service.js';

type UploadedInventoryPhoto = {
  filename: string;
  path: string;
  mimetype: string;
};

const photoExtensions: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

@ApiTags('Logistic Items')
@ApiBearerAuth()
@Controller('logistic-items')
@UseGuards(JwtAuthGuard, RolesGuard)
export class LogisticItemsController {
  constructor(private readonly service: LogisticItemsService) {}

  @Post('photos')
  @Roles('LOGISTIK')
  @UseInterceptors(FileInterceptor('foto', {
    dest: INVENTORY_PHOTO_STORAGE_DIR,
    limits: { fileSize: 5 * 1024 * 1024, files: 1 },
    fileFilter: (_request, file, callback) => {
      const allowed = Object.hasOwn(photoExtensions, file.mimetype);
      callback(allowed ? null : new BadRequestException('Foto harus berformat JPG, PNG, atau WebP'), allowed);
    },
  }))
  async uploadPhoto(@UploadedFile() file?: UploadedInventoryPhoto) {
    if (!file) throw new BadRequestException('Pilih foto inventaris terlebih dahulu');

    const extension = photoExtensions[file.mimetype];
    const filename = `${randomUUID()}${extension}`;
    await rename(file.path, resolve(INVENTORY_PHOTO_STORAGE_DIR, filename));

    return {
      message: 'Foto inventaris berhasil diunggah',
      data: { foto: `${INVENTORY_PHOTO_URL_PREFIX}/${filename}` },
    };
  }

  @Get()
  findAll(@Query() query: LogisticItemQueryDto) {
    return this.service.findAll(query);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.service.findOne(id);
  }

  @Post()
  @Roles('LOGISTIK')
  create(@Body() dto: CreateLogisticItemDto) {
    return this.service.create(dto);
  }

  @Patch(':id')
  @Roles('LOGISTIK')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateLogisticItemDto) {
    return this.service.update(id, dto);
  }

  @Delete(':id')
  @Roles('LOGISTIK')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.service.remove(id);
  }
}
