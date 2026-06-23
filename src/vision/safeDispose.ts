/** Best-effort dispose for Nitro hybrid objects — never call twice. */
export function disposeOnce<T extends { dispose?: () => void }>(
  holder: { current: T | null },
): void {
  const value = holder.current;
  if (value == null) {
    return;
  }
  holder.current = null;
  try {
    value.dispose?.();
  } catch {
    // Native object may already be released.
  }
}
