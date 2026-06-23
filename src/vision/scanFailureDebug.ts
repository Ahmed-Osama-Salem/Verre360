import type { ScanSampleRecord } from './scanSessionAggregator';
import { formatSampleLogLine } from './scanSessionAggregator';
import type { ScanToastCopy } from './scanSessionCopy';

/** Show native alert with session logs when a scan fails (for field debugging). */
export const SHOW_SCAN_FAILURE_DEBUG_ALERT = true;

const MAX_ALERT_CHARS = 3500;
const MAX_LOG_TAIL = 28;

/**
 * Builds alert body: user message + per-sample skip lines + recent session log.
 */
export function buildScanFailureAlertMessage(
  toast: ScanToastCopy,
  samples: ScanSampleRecord[],
  logLines: string[],
): string {
  const parts: string[] = [toast.message, ''];

  if (samples.length > 0) {
    parts.push('Samples:');
    for (const sample of samples) {
      parts.push(formatSampleLogLine(sample));
    }
  } else {
    parts.push('Samples: none captured');
  }

  parts.push('');
  parts.push('Session log:');
  if (logLines.length === 0) {
    parts.push('(empty)');
  } else {
    parts.push(...logLines.slice(-MAX_LOG_TAIL));
  }

  let text = parts.join('\n');
  if (text.length > MAX_ALERT_CHARS) {
    text = `…(truncated)\n${text.slice(text.length - MAX_ALERT_CHARS)}`;
  }
  return text;
}
