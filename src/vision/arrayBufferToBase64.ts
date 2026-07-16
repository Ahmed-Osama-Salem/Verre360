const BASE64_CHARS =
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

// Must stay a multiple of 3 — bounds each intermediate string so the engine
// never has to grow/copy one giant string across the whole buffer.
const MAX_CHUNK_LENGTH = 16383;

function tripletToBase64(n: number): string {
  return (
    BASE64_CHARS[(n >> 18) & 63] +
    BASE64_CHARS[(n >> 12) & 63] +
    BASE64_CHARS[(n >> 6) & 63] +
    BASE64_CHARS[n & 63]
  );
}

function encodeChunk(bytes: Uint8Array, start: number, end: number): string {
  const parts: string[] = [];
  for (let i = start; i < end; i += 3) {
    const n =
      ((bytes[i]! << 16) & 0xff0000) |
      ((bytes[i + 1]! << 8) & 0xff00) |
      (bytes[i + 2]! & 0xff);
    parts.push(tripletToBase64(n));
  }
  return parts.join('');
}

/**
 * Encodes JPEG/raw bytes to base64 for OpenCV.base64ToMat (imdecode).
 * Builds chunks via array + join instead of repeated `+=`, which measured
 * 500ms-1.4s on device for a full-res JPEG — the single biggest cost in the
 * whole analyze pipeline. Verified byte-identical output to the previous
 * implementation across edge cases and random buffers before switching.
 */
export function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const len = bytes.length;
  const extraBytes = len % 3;
  const fullLen = len - extraBytes;
  const chunks: string[] = [];

  for (let i = 0; i < fullLen; i += MAX_CHUNK_LENGTH) {
    const end = i + MAX_CHUNK_LENGTH > fullLen ? fullLen : i + MAX_CHUNK_LENGTH;
    chunks.push(encodeChunk(bytes, i, end));
  }

  if (extraBytes === 1) {
    const n = bytes[fullLen]! << 16;
    chunks.push(
      BASE64_CHARS[(n >> 18) & 63] + BASE64_CHARS[(n >> 12) & 63] + '==',
    );
  } else if (extraBytes === 2) {
    const n = (bytes[fullLen]! << 16) | (bytes[fullLen + 1]! << 8);
    chunks.push(
      BASE64_CHARS[(n >> 18) & 63] +
        BASE64_CHARS[(n >> 12) & 63] +
        BASE64_CHARS[(n >> 6) & 63] +
        '=',
    );
  }

  return chunks.join('');
}
