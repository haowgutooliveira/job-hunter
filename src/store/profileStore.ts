import { defineStore } from 'pinia';
import * as api from '@/api/profile';
import { toApiError } from '@/domain/apiErrors';
import type { ApiProfile, ProfileInput } from '@/types/api';

export const useProfileStore = defineStore('profile', {
  state: () => ({
    profile: null as ApiProfile | null,
    state: 'loading' as 'loading' | 'error' | 'ready'
  }),
  actions: {
    async load() {
      this.state = 'loading';
      try {
        this.profile = await api.getProfile();
        this.state = 'ready';
      } catch {
        this.state = 'error';
      }
    },
    async save(payload: ProfileInput) {
      try {
        this.profile = await api.saveProfile(payload);
      } catch (e) {
        throw toApiError(e, 'profile');
      }
    }
  }
});
