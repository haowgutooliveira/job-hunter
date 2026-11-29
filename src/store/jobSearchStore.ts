import { defineStore } from 'pinia';
import * as api from '@/api/jobSearch';
import { mergeRetry } from '@/domain/jobSearch';
import { toApiError, type ApiError } from '@/domain/apiErrors';
import type { ApiJob, JobSearchRequest, JobSearchResponse } from '@/types/api';

export const useJobSearchStore = defineStore('jobSearch', {
  state: () => ({
    summary: null as JobSearchResponse | null,
    running: false,
    error: null as ApiError | null,
    lastPayload: null as JobSearchRequest | null,
    /** Algo foi gravado (busca ou importação): a lista de vagas precisa recarregar. */
    changed: false
  }),
  actions: {
    reset() {
      this.summary = null;
      this.running = false;
      this.error = null;
      this.lastPayload = null;
      this.changed = false;
    },
    async run(payload: JobSearchRequest) {
      if (this.running) return;
      this.running = true;
      this.error = null;
      this.lastPayload = payload;
      try {
        this.summary = await api.runJobSearch(payload);
        this.changed = true;
      } catch (e) {
        this.error = toApiError(e, 'job-search');
      } finally {
        this.running = false;
      }
    },
    async retryLast() {
      if (this.lastPayload) await this.run(this.lastPayload);
    },
    /** Reexecuta só uma empresa, com os mesmos filtros, e funde o resultado no resumo atual. */
    async retryCompany(id: number) {
      if (this.running || !this.summary) return;
      this.running = true;
      this.error = null;
      try {
        const res = await api.runJobSearch({ ...this.lastPayload, company_source_ids: [id] });
        this.summary = mergeRetry(this.summary, res);
        this.changed = true;
      } catch (e) {
        this.error = toApiError(e, 'job-search');
      } finally {
        this.running = false;
      }
    },
    async importUrl(url: string): Promise<ApiJob> {
      try {
        const job = await api.importJobUrl(url);
        this.changed = true;
        return job;
      } catch (e) {
        throw toApiError(e, 'job-import');
      }
    }
  }
});
