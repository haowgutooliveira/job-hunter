import http from './http';
import { cleanParams } from '@/domain/apiParams';
import type { ApiApplication, ApiHistory, ApplicationListParams, Page, StatusChangeInput } from '@/types/api';

export async function listApplications(params: ApplicationListParams = {}): Promise<Page<ApiApplication>> {
  return (await http.get('/api/applications', { params: cleanParams(params) })).data;
}
export async function createApplication(payload: { job_id: number; notes?: string }): Promise<ApiApplication> {
  return (await http.post('/api/applications', payload)).data;
}
export async function changeStatus(id: number, payload: StatusChangeInput): Promise<ApiApplication> {
  return (await http.post(`/api/applications/${id}/status`, payload)).data;
}
export async function getHistory(id: number): Promise<ApiHistory[]> {
  return (await http.get(`/api/applications/${id}/history`)).data;
}
export async function deleteApplication(id: number): Promise<void> {
  await http.delete(`/api/applications/${id}`);
}
