import type { JobParseRequest } from '@/types/api';

/** Monta o payload do parse; null quando não há texto nem URL para enviar. */
export function buildParseRequest(input: { text?: string; url?: string }): JobParseRequest | null {
  const text = input.text?.trim();
  const url = input.url?.trim();
  if (!text && !url) return null;
  return { ...(text ? { text } : {}), ...(url ? { url } : {}) };
}

export const INVALID_URL_MESSAGE = 'Informe um link válido, começando com http:// ou https://.';

/** Validação de URL no cliente; retorna '' quando válida ou a mensagem em pt-BR. */
export function validateJobUrl(value: string): string {
  try {
    const u = new URL(value.trim());
    return (u.protocol === 'http:' || u.protocol === 'https:') && u.hostname ? '' : INVALID_URL_MESSAGE;
  } catch {
    return INVALID_URL_MESSAGE;
  }
}
