import { Buffer } from 'buffer';
import { arrayBufferToBase64 } from './arrayBufferToBase64';

function toArrayBuffer(bytes: number[]): ArrayBuffer {
  const u8 = new Uint8Array(bytes);
  return u8.buffer.slice(u8.byteOffset, u8.byteOffset + u8.byteLength);
}

describe('arrayBufferToBase64', () => {
  it('matches Node Buffer base64 for empty input', () => {
    const bytes: number[] = [];
    expect(arrayBufferToBase64(toArrayBuffer(bytes))).toBe(
      Buffer.from(bytes).toString('base64'),
    );
  });

  it('matches Node Buffer base64 across remainder lengths (0, 1, 2 mod 3)', () => {
    for (let len = 0; len < 20; len++) {
      const bytes = Array.from({ length: len }, (_, i) => (i * 37 + 11) % 256);
      expect(arrayBufferToBase64(toArrayBuffer(bytes))).toBe(
        Buffer.from(bytes).toString('base64'),
      );
    }
  });

  it('matches Node Buffer base64 across a chunk boundary (16383 bytes)', () => {
    const lengths = [16382, 16383, 16384, 16385, 32766, 32767, 32768];
    for (const len of lengths) {
      const bytes = Array.from({ length: len }, (_, i) => (i * 53) % 256);
      expect(arrayBufferToBase64(toArrayBuffer(bytes))).toBe(
        Buffer.from(bytes).toString('base64'),
      );
    }
  });

  it('matches Node Buffer base64 for random large buffers', () => {
    for (let trial = 0; trial < 5; trial++) {
      const len = 500000 + trial * 137;
      const bytes = Array.from({ length: len }, () =>
        Math.floor(Math.random() * 256),
      );
      expect(arrayBufferToBase64(toArrayBuffer(bytes))).toBe(
        Buffer.from(bytes).toString('base64'),
      );
    }
  });
});
