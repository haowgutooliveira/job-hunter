import http from './http';
import type { ApiProfile, ProfileInput } from '@/types/api';

/** Devolve null quando ainda não há perfil (404). */
export async function getProfile(): Promise<ApiProfile | null> {
  try {
    return (await http.get('/api/profile')).data;
  } catch (e: any) {
    if (e?.response?.status === 404) return null;
    throw e;
  }
}
export async function saveProfile(payload: ProfileInput): Promise<ApiProfile> {
  return (await http.put('/api/profile', payload)).data;
}
