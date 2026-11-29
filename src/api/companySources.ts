import http from './http';
import type { ApiCompanySource, CompanySourceCreate, CompanySourceUpdate, Page } from '@/types/api';

export async function listCompanySources(): Promise<Page<ApiCompanySource>> {
  return (await http.get('/api/company-sources', { params: { limit: 100 } })).data;
}
export async function createCompanySource(payload: CompanySourceCreate): Promise<ApiCompanySource> {
  return (await http.post('/api/company-sources', payload)).data;
}
export async function updateCompanySource(id: number, payload: CompanySourceUpdate): Promise<ApiCompanySource> {
  return (await http.patch(`/api/company-sources/${id}`, payload)).data;
}
export async function deleteCompanySource(id: number): Promise<void> {
  await http.delete(`/api/company-sources/${id}`);
}
