import { defineStore } from 'pinia';
import * as api from '@/api/jobs';
import { toApiError } from '@/domain/apiErrors';
import type { ApiJob, JobCreate, JobListParams } from '@/types/api';

const PAGE_SIZE = 20;
type Filters = Pick<JobListParams, 'source' | 'company' | 'q'>;

export const useJobsStore = defineStore('jobs', {
  state: () => ({
    items: [] as ApiJob[],
    total: 0,
    filters: {} as Filters,
    catalog: [] as ApiJob[],
    state: 'loading' as 'loading' | 'empty' | 'error' | 'ready'
  }),
  getters: {
    titleOf: (s) => (id: number) => s.catalog.find((j) => j.id === id)
  },
  actions: {
    /** Carrega todas as vagas (para resolver título/empresa nas candidaturas). */
    async loadCatalog() {
      const all: ApiJob[] = [];
      for (;;) {
        const page = await api.listJobs({ limit: 100, offset: all.length });
        all.push(...page.items);
        if (!page.items.length || all.length >= page.total) break;
      }
      this.catalog = all;
    },
    async load(filters?: Filters) {
      if (filters) this.filters = filters;
      this.state = 'loading';
      try {
        const page = await api.listJobs({ limit: PAGE_SIZE, offset: 0, ...this.filters });
        this.items = page.items;
        this.total = page.total;
        this.state = page.items.length ? 'ready' : 'empty';
      } catch {
        this.state = 'error';
      }
    },
    async loadMore() {
      try {
        const page = await api.listJobs({ limit: PAGE_SIZE, offset: this.items.length, ...this.filters });
        this.items = [...this.items, ...page.items];
        this.total = page.total;
      } catch (e) {
        throw toApiError(e, 'job');
      }
    },
    async create(payload: JobCreate) {
      let job: ApiJob;
      try {
        job = await api.createJob(payload);
      } catch (e) {
        throw toApiError(e, 'job');
      }
      await this.load();
      return job;
    },
    async remove(id: number) {
      try {
        await api.deleteJob(id);
      } catch (e) {
        throw toApiError(e, 'job-delete');
      }
      await this.load();
    }
  }
});
