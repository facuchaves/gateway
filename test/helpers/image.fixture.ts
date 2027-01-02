export const PNG_1X1 = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
);

export function pngUpload(overrides: Record<string, unknown> = {}) {
  return {
    buffer: PNG_1X1,
    mimetype: 'image/png',
    originalname: 'photo.png',
    size: PNG_1X1.length,
    ...overrides,
  };
}
