import { defineStore } from 'pinia';
import * as api from '@/api/companySources';
import { toApiError } from '@/domain/apiErrors';
import type { ApiCompanySource, CompanySourceCreate, CompanySourceUpdate } from '@/types/api';

export const useCompanySourcesStore = defineStore('companySources', {
  state: () => ({
    items: [] as ApiCompanySource[],
    state: 'loading' as 'loading' | 'empty' | 'error' | 'ready'
  }),
  getters: {
    active: (s) => s.items.filter((c) => c.active)
  },
  actions: {
    async load() {
      this.state = 'loading';
      try {
        this.items = (await api.listCompanySources()).items;
        this.state = this.items.length ? 'ready' : 'empty';
      } catch {
        this.state = 'error';
      }
    },
    async create(payload: CompanySourceCreate) {
      try {
        await api.createCompanySource(payload);
      } catch (e) {
        throw toApiError(e, 'company-source');
      }
      await this.load();
    },
    async update(id: number, payload: CompanySourceUpdate) {
      try {
        await api.updateCompanySource(id, payload);
      } catch (e) {
        throw toApiError(e, 'company-source');
      }
      await this.load();
    },
    async remove(id: number) {
      try {
        await api.deleteCompanySource(id);
      } catch (e) {
        throw toApiError(e, 'company-source');
      }
      await this.load();
    }
  }
});
