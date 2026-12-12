import {
  Body,
  BadRequestException,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UseGuards,
  UseInterceptors,
  UploadedFile,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';
import { randomUUID } from 'node:crypto';
import { rename } from 'node:fs/promises';
import { resolve } from 'node:path';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { ROOM_PHOTO_STORAGE_DIR, ROOM_PHOTO_URL_PREFIX } from '../common/photo-storage.js';
import { CreateRoomDto, RoomQueryDto, UpdateRoomDto } from './dto/room.dto.js';
import { RoomsService } from './rooms.service.js';

type UploadedRoomPhoto = {
  filename: string;
  path: string;
  mimetype: string;
};

const photoExtensions: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

@ApiTags('Rooms')
@ApiBearerAuth()
@Controller('rooms')
@UseGuards(JwtAuthGuard, RolesGuard)
export class RoomsController {
  constructor(private readonly service: RoomsService) {}

  @Post('photos')
  @Roles('LOGISTIK')
  @UseInterceptors(FileInterceptor('foto', {
    dest: ROOM_PHOTO_STORAGE_DIR,
    limits: { fileSize: 5 * 1024 * 1024, files: 1 },
    fileFilter: (_request, file, callback) => {
      const allowed = Object.hasOwn(photoExtensions, file.mimetype);
      callback(allowed ? null : new BadRequestException('Foto harus berformat JPG, PNG, atau WebP'), allowed);
    },
  }))
  async uploadRoomPhoto(@UploadedFile() file?: UploadedRoomPhoto) {
    if (!file) throw new BadRequestException('Pilih foto ruangan terlebih dahulu');

    const extension = photoExtensions[file.mimetype];
    const filename = `${randomUUID()}${extension}`;
    await rename(file.path, resolve(ROOM_PHOTO_STORAGE_DIR, filename));

    return {
      message: 'Foto ruangan berhasil diunggah',
      data: { foto: `${ROOM_PHOTO_URL_PREFIX}/${filename}` },
    };
  }

  @Get()
  findAll(@Query() query: RoomQueryDto) {
    return this.service.findAll(query);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.service.findOne(id);
  }

  @Post()
  @Roles('LOGISTIK')
  create(@Body() dto: CreateRoomDto) {
    return this.service.create(dto);
  }

  @Patch(':id')
  @Roles('LOGISTIK')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateRoomDto) {
    return this.service.update(id, dto);
  }

  @Delete(':id')
  @Roles('LOGISTIK')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.service.remove(id);
  }
}
