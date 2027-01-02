import {
  detectImageType,
  extensionForImageType,
} from '../../src/storage/image-type';
import { PNG_1X1 } from '../helpers/image.fixture';

describe('detectImageType (unit)', () => {
  it('should detect png, jpeg and webp signatures', () => {
    expect(detectImageType(PNG_1X1)).toBe('image/png');
    expect(detectImageType(Buffer.from([0xff, 0xd8, 0xff, 0x00]))).toBe(
      'image/jpeg',
    );
    expect(
      detectImageType(Buffer.from('RIFF....WEBP', 'ascii')),
    ).toBe('image/webp');
  });

  it('should reject empty or unknown content', () => {
    expect(detectImageType(Buffer.alloc(0))).toBeNull();
    expect(detectImageType(Buffer.from('fake-image'))).toBeNull();
  });

  it('should map extensions', () => {
    expect(extensionForImageType('image/png')).toBe('png');
    expect(extensionForImageType('image/jpeg')).toBe('jpeg');
    expect(extensionForImageType('image/webp')).toBe('webp');
  });
});
