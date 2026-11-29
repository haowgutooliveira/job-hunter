export function settingToText(value: unknown): string {
  return typeof value === 'string' ? value : JSON.stringify(value);
}

/** Texto digitado → valor: strings ficam strings; demais tipos precisam ser JSON válido. */
export function textToSetting(text: string, original: unknown): { ok: true; value: unknown } | { ok: false } {
  if (typeof original === 'string' || original === undefined) {
    if (original === undefined) {
      try {
        return { ok: true, value: JSON.parse(text) };
      } catch {
        return { ok: true, value: text };
      }
    }
    return { ok: true, value: text };
  }
  try {
    return { ok: true, value: JSON.parse(text) };
  } catch {
    return { ok: false };
  }
}
