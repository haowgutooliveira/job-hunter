import http from './http';

export async function listSettings(): Promise<Record<string, unknown>> {
  return (await http.get('/api/settings')).data.values;
}
export async function saveSetting(key: string, value: unknown): Promise<Record<string, unknown>> {
  return (await http.put(`/api/settings/${encodeURIComponent(key)}`, { value })).data.values;
}
