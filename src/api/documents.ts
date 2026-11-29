import http from './http';
import { cleanParams } from '@/domain/apiParams';
import type { ApiDocument, ApiDocumentKind, Page } from '@/types/api';

export async function listDocuments(params: { limit?: number; offset?: number } = {}): Promise<Page<ApiDocument>> {
  return (await http.get('/api/documents', { params: cleanParams(params) })).data;
}
export async function uploadDocument(file: File, opts: { kind: ApiDocumentKind; applicationId?: number | null }): Promise<ApiDocument> {
  const form = new FormData();
  form.append('file', file);
  form.append('kind', opts.kind);
  if (opts.applicationId != null) form.append('application_id', String(opts.applicationId));
  return (await http.post('/api/documents', form)).data;
}
export async function updateDocument(id: number, payload: { kind?: ApiDocumentKind; application_id?: number | null }): Promise<ApiDocument> {
  return (await http.patch(`/api/documents/${id}`, payload)).data;
}
export async function deleteDocument(id: number): Promise<void> {
  await http.delete(`/api/documents/${id}`);
}
export function downloadUrl(id: number): string {
  return `${http.defaults.baseURL}/api/documents/${id}/download`;
}
