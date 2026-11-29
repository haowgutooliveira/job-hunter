import { defineStore } from 'pinia';
import * as api from '@/api/applications';
import { toApiError } from '@/domain/apiErrors';
import type { ApiApplication, ApiHistory } from '@/types/api';

const inflight = new Map<number, Promise<void>>();

export const useApplicationsStore = defineStore('applications', {
  state: () => ({
    items: [] as ApiApplication[],
    state: 'loading' as 'loading' | 'empty' | 'error' | 'ready',
    busy: [] as number[]
  }),
  getters: {
    byJobId: (s) => (jobId: number) => s.items.find((a) => a.job_id === jobId),
    isBusy: (s) => (jobId: number) => s.busy.includes(jobId)
  },
  actions: {
    async load() {
      this.state = 'loading';
      try {
        const page = await api.listApplications({ limit: 100 });
        this.items = page.items;
        this.state = page.items.length ? 'ready' : 'empty';
      } catch {
        this.state = 'error';
      }
    },
    /** Muda o status de forma otimista; em caso de falha volta ao anterior e rejeita com ApiError. */
    async changeStatus(id: number, status: string): Promise<string> {
      const idx = this.items.findIndex((a) => a.id === id);
      const previous = this.items[idx]?.status ?? '';
      if (idx >= 0) this.items[idx] = { ...this.items[idx], status };
      try {
        const updated = await api.changeStatus(id, { status });
        const i = this.items.findIndex((a) => a.id === id);
        if (i >= 0 && updated) this.items[i] = updated;
        return previous;
      } catch (e) {
        const i = this.items.findIndex((a) => a.id === id);
        if (i >= 0) this.items[i] = { ...this.items[i], status: previous };
        throw toApiError(e, 'application');
      }
    },
    /** Cria a candidatura da vaga e a move para SHORTLISTED. Chamadas repetidas reaproveitam a primeira. */
    shortlist(jobId: number): Promise<void> {
      const running = inflight.get(jobId);
      if (running) return running;
      this.busy.push(jobId);
      const p = (async () => {
        try {
          const created = await api.createApplication({ job_id: jobId });
          this.items.push(created);
          await this.changeStatus(created.id, 'SHORTLISTED');
        } catch (e) {
          await this.load();
          throw toApiError(e, 'application');
        } finally {
          inflight.delete(jobId);
          this.busy = this.busy.filter((j) => j !== jobId);
        }
      })();
      inflight.set(jobId, p);
      return p;
    },
    async history(id: number): Promise<ApiHistory[]> {
      try {
        return await api.getHistory(id);
      } catch (e) {
        throw toApiError(e, 'application');
      }
    },
    async remove(id: number) {
      try {
        await api.deleteApplication(id);
      } catch (e) {
        throw toApiError(e, 'application');
      }
      this.items = this.items.filter((a) => a.id !== id);
      this.state = this.items.length ? 'ready' : 'empty';
    }
  }
});
