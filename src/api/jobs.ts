import http from './http';
import { cleanParams } from '@/domain/apiParams';
import type { ApiJob, JobCreate, JobListParams, Page } from '@/types/api';

export async function listJobs(params: JobListParams = {}): Promise<Page<ApiJob>> {
  return (await http.get('/api/jobs', { params: cleanParams(params) })).data;
}
export async function createJob(payload: JobCreate): Promise<ApiJob> {
  return (await http.post('/api/jobs', payload)).data;
}
export async function getJob(id: number): Promise<ApiJob> {
  return (await http.get(`/api/jobs/${id}`)).data;
}
export async function deleteJob(id: number): Promise<void> {
  await http.delete(`/api/jobs/${id}`);
}
