import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('@/api/http', () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), patch: vi.fn(), delete: vi.fn(), defaults: { baseURL: 'http://api.test' } }
}));

import http from '@/api/http';
import { listJobs, createJob, getJob, deleteJob, parseJobText, checkDuplicates } from '@/api/jobs';
import { listApplications, createApplication, changeStatus, getHistory, deleteApplication } from '@/api/applications';
import { getProfile, saveProfile } from '@/api/profile';
import { listDocuments, uploadDocument, updateDocument, deleteDocument, downloadUrl } from '@/api/documents';
import { listSettings, saveSetting } from '@/api/settings';
import { httpError } from '../helpers/fixtures';

const h = http as any;
beforeEach(() => vi.resetAllMocks());

describe('api/jobs — entrada de vagas (FE-02)', () => {
  it('parseJobText faz POST /api/jobs/parse com texto e url, omitindo vazios', async () => {
    h.post.mockResolvedValue({ data: { title: 'T', missing: [] } });
    const out = await parseJobText({ text: 'Cargo: X', url: '' });
    expect(h.post).toHaveBeenCalledWith('/api/jobs/parse', { text: 'Cargo: X' });
    expect(out).toEqual({ title: 'T', missing: [] });
  });

  it('parseJobText por URL envia só a url', async () => {
    h.post.mockResolvedValue({ data: {} });
    await parseJobText({ url: 'https://acme.gupy.io/jobs/1' });
    expect(h.post).toHaveBeenCalledWith('/api/jobs/parse', { url: 'https://acme.gupy.io/jobs/1' });
  });

  it('checkDuplicates faz POST /api/jobs/check-duplicates com os campos informados', async () => {
    h.post.mockResolvedValue({ data: { exact: null, similar: [] } });
    const out = await checkDuplicates({ title: 'Analista', company: 'Acme', url: null });
    expect(h.post).toHaveBeenCalledWith('/api/jobs/check-duplicates', { title: 'Analista', company: 'Acme' });
    expect(out).toEqual({ exact: null, similar: [] });
  });
});

describe('api/jobs', () => {
  it('listJobs envia filtros e paginação como query params e omite vazios', async () => {
    h.get.mockResolvedValue({ data: { items: [], total: 0 } });
    const out = await listJobs({ source: 'LEVER', company: '', q: 'growth', limit: 20, offset: 40 });
    expect(h.get).toHaveBeenCalledWith('/api/jobs', { params: { source: 'LEVER', q: 'growth', limit: 20, offset: 40 } });
    expect(out).toEqual({ items: [], total: 0 });
  });

  it('createJob faz POST com o payload', async () => {
    h.post.mockResolvedValue({ data: { id: 1 } });
    const payload = { title: 'T', company: 'C', url: 'https://x.example/1' };
    expect(await createJob(payload)).toEqual({ id: 1 });
    expect(h.post).toHaveBeenCalledWith('/api/jobs', payload);
  });

  it('getJob e deleteJob usam o id na URL', async () => {
    h.get.mockResolvedValue({ data: { id: 3 } });
    await getJob(3);
    expect(h.get).toHaveBeenCalledWith('/api/jobs/3');
    h.delete.mockResolvedValue({ status: 204 });
    await deleteJob(3);
    expect(h.delete).toHaveBeenCalledWith('/api/jobs/3');
  });
});

describe('api/applications', () => {
  it('listApplications repassa status e job_id', async () => {
    h.get.mockResolvedValue({ data: { items: [], total: 0 } });
    await listApplications({ status: 'APPLIED', job_id: 2 });
    expect(h.get).toHaveBeenCalledWith('/api/applications', { params: { status: 'APPLIED', job_id: 2 } });
  });

  it('createApplication, changeStatus, getHistory e deleteApplication', async () => {
    h.post.mockResolvedValue({ data: { id: 10 } });
    await createApplication({ job_id: 1 });
    expect(h.post).toHaveBeenCalledWith('/api/applications', { job_id: 1 });
    await changeStatus(10, { status: 'PREPARING', note: 'n' });
    expect(h.post).toHaveBeenCalledWith('/api/applications/10/status', { status: 'PREPARING', note: 'n' });
    h.get.mockResolvedValue({ data: [] });
    expect(await getHistory(10)).toEqual([]);
    expect(h.get).toHaveBeenCalledWith('/api/applications/10/history');
    h.delete.mockResolvedValue({});
    await deleteApplication(10);
    expect(h.delete).toHaveBeenCalledWith('/api/applications/10');
  });
});

describe('api/profile', () => {
  it('getProfile devolve null quando a API responde 404', async () => {
    h.get.mockRejectedValue(httpError(404, { detail: 'Profile not found', code: 'NOT_FOUND' }));
    expect(await getProfile()).toBeNull();
  });

  it('getProfile propaga outros erros', async () => {
    h.get.mockRejectedValue(httpError(500, { detail: 'x', code: 'INTERNAL_ERROR' }));
    await expect(getProfile()).rejects.toBeTruthy();
  });

  it('saveProfile faz PUT', async () => {
    h.put.mockResolvedValue({ data: { id: 1 } });
    await saveProfile({ full_name: 'A', salary_expectation: 1 });
    expect(h.put).toHaveBeenCalledWith('/api/profile', { full_name: 'A', salary_expectation: 1 });
  });
});

describe('api/documents', () => {
  it('uploadDocument envia multipart com arquivo, tipo e vínculo', async () => {
    h.post.mockResolvedValue({ data: { id: 5 } });
    const file = new File(['abc'], 'cv.pdf', { type: 'application/pdf' });
    await uploadDocument(file, { kind: 'RESUME', applicationId: 10 });
    const [url, body] = h.post.mock.calls[0];
    expect(url).toBe('/api/documents');
    expect(body).toBeInstanceOf(FormData);
    expect((body as FormData).get('file')).toBeInstanceOf(File);
    expect((body as FormData).get('kind')).toBe('RESUME');
    expect((body as FormData).get('application_id')).toBe('10');
  });

  it('listDocuments, updateDocument, deleteDocument e downloadUrl', async () => {
    h.get.mockResolvedValue({ data: { items: [], total: 0 } });
    await listDocuments();
    expect(h.get).toHaveBeenCalledWith('/api/documents', { params: {} });
    h.patch.mockResolvedValue({ data: {} });
    await updateDocument(5, { kind: 'OTHER' });
    expect(h.patch).toHaveBeenCalledWith('/api/documents/5', { kind: 'OTHER' });
    h.delete.mockResolvedValue({});
    await deleteDocument(5);
    expect(h.delete).toHaveBeenCalledWith('/api/documents/5');
    expect(downloadUrl(5)).toBe('http://api.test/api/documents/5/download');
  });
});

describe('api/settings', () => {
  it('listSettings devolve o mapa de valores e saveSetting faz PUT por chave', async () => {
    h.get.mockResolvedValue({ data: { values: { a: 1 } } });
    expect(await listSettings()).toEqual({ a: 1 });
    h.put.mockResolvedValue({ data: { values: { a: 2 } } });
    expect(await saveSetting('a', 2)).toEqual({ a: 2 });
    expect(h.put).toHaveBeenCalledWith('/api/settings/a', { value: 2 });
  });
});
