/**
 * Reads a local image file into a raw base64 string for OpenCV.base64ToMat.
 */
export async function readImageAsBase64(filePath: string): Promise<string> {
  const uri = filePath.startsWith('file://') ? filePath : `file://${filePath}`;
  const response = await fetch(uri);

  if (!response.ok) {
    throw new Error(`Failed to read image at ${filePath}`);
  }

  const blob = await response.blob();

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = reader.result;
      if (typeof result !== 'string') {
        reject(new Error('Unexpected FileReader result'));
        return;
      }
      const commaIndex = result.indexOf(',');
      const base64 =
        commaIndex >= 0 ? result.slice(commaIndex + 1) : result;
      if (!base64) {
        reject(new Error('Empty image data'));
        return;
      }
      resolve(base64);
    };
    reader.onerror = () => reject(reader.error ?? new Error('FileReader failed'));
    reader.readAsDataURL(blob);
  });
}
