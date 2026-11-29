import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';

vi.mock('@/api/jobs');
vi.mock('@/api/applications');
vi.mock('@/api/profile');

import * as jobsApi from '@/api/jobs';
import * as appsApi from '@/api/applications';
import * as profileApi from '@/api/profile';
import { useJobsStore } from '@/store/jobsStore';
import { useApplicationsStore } from '@/store/applicationsStore';
import { useProfileStore } from '@/store/profileStore';
import { apiJob, apiApplication, apiProfile, deferred, httpError, networkError } from '../helpers/fixtures';

const jobs = vi.mocked(jobsApi);
const apps = vi.mocked(appsApi);
const profile = vi.mocked(profileApi);

beforeEach(() => {
  vi.resetAllMocks();
  setActivePinia(createPinia());
  localStorage.clear();
});

describe('jobsStore', () => {
  it('load busca com paginação padrão e filtros e guarda items/total', async () => {
    jobs.listJobs.mockResolvedValue({ items: [apiJob()], total: 1 } as any);
    const s = useJobsStore();
    await s.load({ source: 'LEVER', q: 'x' });
    expect(jobs.listJobs).toHaveBeenCalledWith({ limit: 20, offset: 0, source: 'LEVER', q: 'x' });
    expect(s.items).toHaveLength(1);
    expect(s.total).toBe(1);
    expect(s.state).toBe('ready');
  });

  it('lista vazia → state empty; falha → state error', async () => {
    const s = useJobsStore();
    jobs.listJobs.mockResolvedValueOnce({ items: [], total: 0 } as any);
    await s.load();
    expect(s.state).toBe('empty');
    jobs.listJobs.mockRejectedValueOnce(networkError());
    await s.load();
    expect(s.state).toBe('error');
  });

  it('create chama a API e recarrega a lista com os filtros atuais', async () => {
    jobs.listJobs.mockResolvedValue({ items: [apiJob()], total: 1 } as any);
    jobs.createJob.mockResolvedValue(apiJob({ id: 2 }) as any);
    const s = useJobsStore();
    await s.load({ q: 'x' });
    await s.create({ title: 'T', company: 'C', url: 'https://x.example/2' });
    expect(jobs.createJob).toHaveBeenCalledOnce();
    expect(jobs.listJobs).toHaveBeenLastCalledWith({ limit: 20, offset: 0, q: 'x' });
  });

  it('create rejeita com ApiError tipado (409)', async () => {
    jobs.createJob.mockRejectedValue(httpError(409, { detail: 'dup', code: 'CONFLICT' }));
    const s = useJobsStore();
    await expect(s.create({ title: 'T', company: 'C', url: 'https://x.example/2' })).rejects.toMatchObject({ status: 409 });
  });

  it('remove chama a API e recarrega', async () => {
    jobs.listJobs.mockResolvedValue({ items: [], total: 0 } as any);
    jobs.deleteJob.mockResolvedValue(undefined as any);
    await useJobsStore().remove(1);
    expect(jobs.deleteJob).toHaveBeenCalledWith(1);
    expect(jobs.listJobs).toHaveBeenCalled();
  });
});

describe('applicationsStore', () => {
  const seed = async () => {
    apps.listApplications.mockResolvedValue({ items: [apiApplication()], total: 1 } as any);
    const s = useApplicationsStore();
    await s.load();
    return s;
  };

  it('load guarda as candidaturas e expõe busca por job_id', async () => {
    const s = await seed();
    expect(s.state).toBe('ready');
    expect(s.byJobId(1)?.id).toBe(10);
    expect(s.byJobId(99)).toBeUndefined();
  });

  it('changeStatus é otimista: muda antes da resposta e confirma depois', async () => {
    const s = await seed();
    const d = deferred<any>();
    apps.changeStatus.mockReturnValue(d.promise);
    const p = s.changeStatus(10, 'PREPARING');
    expect(s.items[0].status).toBe('PREPARING');
    d.resolve(apiApplication({ status: 'PREPARING' }));
    await p;
    expect(apps.changeStatus).toHaveBeenCalledWith(10, { status: 'PREPARING' });
    expect(s.items[0].status).toBe('PREPARING');
  });

  it('changeStatus faz rollback e propaga o erro quando a API falha', async () => {
    const s = await seed();
    apps.changeStatus.mockRejectedValue(networkError());
    await expect(s.changeStatus(10, 'APPLIED')).rejects.toMatchObject({ code: 'NETWORK' });
    expect(s.items[0].status).toBe('DISCOVERED');
  });

  it('shortlist cria a candidatura e a move para SHORTLISTED', async () => {
    apps.listApplications.mockResolvedValue({ items: [], total: 0 } as any);
    apps.createApplication.mockResolvedValue(apiApplication() as any);
    apps.changeStatus.mockResolvedValue(apiApplication({ status: 'SHORTLISTED' }) as any);
    const s = useApplicationsStore();
    await s.shortlist(1);
    expect(apps.createApplication).toHaveBeenCalledWith({ job_id: 1 });
    expect(apps.changeStatus).toHaveBeenCalledWith(10, { status: 'SHORTLISTED' });
  });

  it('shortlist em andamento bloqueia segunda chamada para a mesma vaga', async () => {
    apps.listApplications.mockResolvedValue({ items: [], total: 0 } as any);
    const d = deferred<any>();
    apps.createApplication.mockReturnValue(d.promise);
    apps.changeStatus.mockResolvedValue(apiApplication({ status: 'SHORTLISTED' }) as any);
    const s = useApplicationsStore();
    const p1 = s.shortlist(1);
    const p2 = s.shortlist(1);
    expect(s.isBusy(1)).toBe(true);
    d.resolve(apiApplication());
    await Promise.all([p1, p2]);
    expect(apps.createApplication).toHaveBeenCalledTimes(1);
    expect(s.isBusy(1)).toBe(false);
  });

  it('409 ao criar recarrega a lista e propaga mensagem amigável', async () => {
    apps.listApplications.mockResolvedValue({ items: [apiApplication()], total: 1 } as any);
    apps.createApplication.mockRejectedValue(httpError(409, { detail: 'dup', code: 'CONFLICT' }));
    const s = useApplicationsStore();
    await expect(s.shortlist(1)).rejects.toMatchObject({ status: 409, message: 'Já existe candidatura para esta vaga.' });
    expect(apps.listApplications).toHaveBeenCalled();
  });

  it('history delega à API e remove apaga e recarrega', async () => {
    apps.getHistory.mockResolvedValue([{ id: 1, from_status: null, to_status: 'DISCOVERED', note: null, changed_at: 'x' }] as any);
    const s = await seed();
    expect(await s.history(10)).toHaveLength(1);
    apps.deleteApplication.mockResolvedValue(undefined as any);
    await s.remove(10);
    expect(apps.deleteApplication).toHaveBeenCalledWith(10);
  });
});

describe('profileStore', () => {
  it('perfil inexistente (null) deixa o estado pronto e vazio', async () => {
    profile.getProfile.mockResolvedValue(null as any);
    const s = useProfileStore();
    await s.load();
    expect(s.profile).toBeNull();
    expect(s.state).toBe('ready');
  });

  it('save envia pela API e nunca grava salário no localStorage', async () => {
    profile.saveProfile.mockResolvedValue(apiProfile({ salary_expectation: 1 }) as any);
    const s = useProfileStore();
    await s.save({ full_name: 'A', salary_expectation: 1 });
    expect(profile.saveProfile).toHaveBeenCalledWith({ full_name: 'A', salary_expectation: 1 });
    expect(s.profile?.salary_expectation).toBe(1);
    expect(localStorage.length).toBe(0);
  });

  it('save com 422 rejeita com fieldErrors', async () => {
    profile.saveProfile.mockRejectedValue(
      httpError(422, { detail: [{ loc: ['body', 'years_experience'], msg: 'ge 0' }], code: 'VALIDATION_ERROR' })
    );
    await expect(useProfileStore().save({ full_name: 'A', years_experience: -1 })).rejects.toMatchObject({
      fieldErrors: { years_experience: 'ge 0' }
    });
  });
});
