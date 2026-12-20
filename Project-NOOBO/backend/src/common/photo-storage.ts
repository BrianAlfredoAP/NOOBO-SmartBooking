import { resolve } from 'node:path';

export const ROOM_PHOTO_STORAGE_DIR = resolve(process.cwd(), 'storage/rooms');
export const INVENTORY_PHOTO_STORAGE_DIR = resolve(process.cwd(), 'storage/inventory');
export const ROOM_PHOTO_URL_PREFIX = '/uploads/rooms';
export const INVENTORY_PHOTO_URL_PREFIX = '/uploads/inventory';
