import Clipboard from '@react-native-clipboard/clipboard';

export async function copyScanDebugLog(text: string): Promise<void> {
  Clipboard.setString(text);
}
