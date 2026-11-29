import http from './http';
import type { ApiJob, JobSearchRequest, JobSearchResponse } from '@/types/api';

export async function runJobSearch(payload: JobSearchRequest): Promise<JobSearchResponse> {
  return (await http.post('/api/job-search/run', payload)).data;
}
export async function importJobUrl(url: string): Promise<ApiJob> {
  return (await http.post('/api/job-search/import-url', { url })).data;
}
