/** JPEG files start with 0xFF 0xD8 */
export function isJpegBytes(buffer: ArrayBuffer): boolean {
  if (buffer.byteLength < 2) {
    return false;
  }
  const bytes = new Uint8Array(buffer);
  return bytes[0] === 0xff && bytes[1] === 0xd8;
}

/** HEIC/HEIF typically contain "ftyp" at offset 4. */
export function isHeicBytes(buffer: ArrayBuffer): boolean {
  if (buffer.byteLength < 12) {
    return false;
  }
  const bytes = new Uint8Array(buffer);
  const ftyp =
    bytes[4] === 0x66 &&
    bytes[5] === 0x74 &&
    bytes[6] === 0x79 &&
    bytes[7] === 0x70;
  if (!ftyp) {
    return false;
  }
  const brand = String.fromCharCode(bytes[8]!, bytes[9]!, bytes[10]!, bytes[11]!);
  return (
    brand.startsWith('heic') ||
    brand.startsWith('heix') ||
    brand.startsWith('mif1') ||
    brand.startsWith('msf1')
  );
}
