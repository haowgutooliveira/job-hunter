import { describe, it, expect, beforeEach } from 'vitest';
import http from '@/api/http';
import { toApiError } from '@/domain/apiErrors';
import { httpError, networkError } from '../helpers/fixtures';

describe('cliente HTTP da API (INF-01)', () => {
  it('usa VITE_API_BASE_URL (ou o padrão local) como baseURL', () => {
    expect(http.defaults.baseURL).toBe(import.meta.env.VITE_API_BASE_URL || 'http://localhost:8010');
  });

  it('não envia Authorization nem lê token do template', async () => {
    sessionStorage.setItem('vma', JSON.stringify({ token: 'abc' }));
    let seen: any;
    await http.request({
      url: '/x',
      adapter: async (config: any) => {
        seen = config;
        return { data: {}, status: 200, statusText: 'OK', headers: {}, config };
      }
    });
    expect(seen.headers.Authorization ?? seen.headers.get?.('Authorization')).toBeFalsy();
    sessionStorage.clear();
  });
});

describe('apiErrors (INF-01)', () => {
  beforeEach(() => undefined);

  it('409 de vaga vira mensagem de vaga duplicada', () => {
    const e = toApiError(httpError(409, { detail: 'dup', code: 'CONFLICT' }), 'job');
    expect(e.status).toBe(409);
    expect(e.code).toBe('CONFLICT');
    expect(e.message).toMatch(/duplicada/i);
  });

  it('409 de candidatura diz que já existe candidatura para a vaga', () => {
    expect(toApiError(httpError(409, { detail: 'dup', code: 'CONFLICT' }), 'application').message).toBe(
      'Já existe candidatura para esta vaga.'
    );
  });

  it('422 mapeia erros por campo a partir do detail do FastAPI', () => {
    const e = toApiError(
      httpError(422, { detail: [{ loc: ['body', 'title'], msg: 'must not be blank', type: 'value_error' }], code: 'VALIDATION_ERROR' })
    );
    expect(e.status).toBe(422);
    expect(e.fieldErrors.title).toBe('must not be blank');
  });

  it('422 do parse de vaga vira mensagem em pt-BR com o erro por campo (FE-02)', () => {
    const e = toApiError(
      httpError(422, { detail: [{ loc: ['body', 'url'], msg: 'URL must be http(s) with a host' }], code: 'VALIDATION_ERROR' }),
      'job-parse'
    );
    expect(e.message).toMatch(/texto|link/i);
    expect(e.message).not.toMatch(/Revise os campos/);
    expect(e.fieldErrors.url).toBeTruthy();
  });

  it('413 e 415 têm mensagens específicas', () => {
    expect(toApiError(httpError(413, { detail: 'x', code: 'PAYLOAD_TOO_LARGE' }), 'document').message).toMatch(/grande/i);
    expect(toApiError(httpError(415, { detail: 'x', code: 'UNSUPPORTED_MEDIA_TYPE' }), 'document').message).toMatch(/formato/i);
  });

  it('sem resposta (API offline) vira NETWORK', () => {
    const e = toApiError(networkError());
    expect(e.code).toBe('NETWORK');
    expect(e.status).toBe(0);
    expect(e.message).toMatch(/servidor/i);
  });

  it('500 não vaza detalhes técnicos', () => {
    const e = toApiError(httpError(500, { detail: 'Traceback boom', code: 'INTERNAL_ERROR' }));
    expect(e.message).not.toContain('Traceback');
  });
});
