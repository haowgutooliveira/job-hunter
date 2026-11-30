import type { JobParseRequest } from '@/types/api';

/** Monta o payload do parse; null quando não há texto nem URL para enviar. */
export function buildParseRequest(input: { text?: string; url?: string }): JobParseRequest | null {
  const text = input.text?.trim();
  const url = input.url?.trim();
  if (!text && !url) return null;
  return { ...(text ? { text } : {}), ...(url ? { url } : {}) };
}
