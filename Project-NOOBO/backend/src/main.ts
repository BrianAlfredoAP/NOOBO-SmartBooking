import { mkdir } from 'node:fs/promises';
import { NestFactory } from '@nestjs/core';
import { ValidationPipe, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import express from 'express';
import helmet from 'helmet';
import { AppModule } from './app.module.js';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter.js';
import { INVENTORY_PHOTO_STORAGE_DIR, ROOM_PHOTO_STORAGE_DIR } from './common/photo-storage.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const config = app.get(ConfigService);

  app.enableShutdownHooks();
  app.setGlobalPrefix('api/v1');
  await Promise.all([
    mkdir(ROOM_PHOTO_STORAGE_DIR, { recursive: true }),
    mkdir(INVENTORY_PHOTO_STORAGE_DIR, { recursive: true }),
  ]);
  app.use(helmet());
<<<<<<< HEAD
=======
  const uploadedPhotoOptions = {
    maxAge: '1d',
    setHeaders: (response: { setHeader: (name: string, value: string) => void }) => response.setHeader('Cross-Origin-Resource-Policy', 'cross-origin'),
  };
  app.use('/api/v1/uploads/rooms', express.static(ROOM_PHOTO_STORAGE_DIR, uploadedPhotoOptions));
  app.use('/api/v1/uploads/inventory', express.static(INVENTORY_PHOTO_STORAGE_DIR, uploadedPhotoOptions));
>>>>>>> 615df66c8771fed4b512830664d684f5e9c91022
  const rawOrigins = config.get<string>('APP_URL') ?? '';
  const origins = rawOrigins
    .split(',')
    .map((item) => item.trim().replace(/\/$/, ''))
    .filter(Boolean);
  app.enableCors({
    origin: origins.length > 0 ? origins : true,
    credentials: true,
  });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  app.useGlobalFilters(new AllExceptionsFilter());

  const swaggerConfig = new DocumentBuilder()
    .setTitle('SmartBooking Campus API')
    .setDescription('REST API backend SmartBooking Campus (NOOBO)')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  SwaggerModule.setup(
    'api/v1/docs',
    app,
    SwaggerModule.createDocument(app, swaggerConfig),
  );

  const port = config.get<number>('PORT') ?? 3000;
  await app.listen(port);
  Logger.log(`Application running on http://localhost:${port}/api/v1/docs`, 'Bootstrap');
}

await bootstrap();
