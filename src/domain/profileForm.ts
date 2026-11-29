import type { ApiProfile, ApiSeniority, ApiWorkModel, ProfileInput } from '@/types/api';

export interface ProfileForm {
  full_name: string;
  headline: string;
  summary: string;
  skills: string;
  years_experience: string;
  seniority: ApiSeniority | null;
  preferred_work_model: ApiWorkModel | null;
  salary_expectation: string;
}

export const emptyProfileForm = (): ProfileForm => ({
  full_name: '',
  headline: '',
  summary: '',
  skills: '',
  years_experience: '',
  seniority: null,
  preferred_work_model: null,
  salary_expectation: ''
});

export function profileToForm(p: ApiProfile | null): ProfileForm {
  if (!p) return emptyProfileForm();
  return {
    full_name: p.full_name,
    headline: p.headline ?? '',
    summary: p.summary ?? '',
    skills: (p.skills ?? []).join(', '),
    years_experience: p.years_experience == null ? '' : String(p.years_experience),
    seniority: p.seniority ?? null,
    preferred_work_model: p.preferred_work_model ?? null,
    salary_expectation: p.salary_expectation == null ? '' : String(p.salary_expectation)
  };
}

const num = (v: string): number | null => (v.trim() === '' || Number.isNaN(Number(v)) ? null : Number(v));

export function formToProfile(f: ProfileForm): ProfileInput {
  return {
    full_name: f.full_name,
    headline: f.headline.trim() || null,
    summary: f.summary.trim() || null,
    skills: f.skills.split(',').map((s) => s.trim()).filter(Boolean),
    years_experience: num(f.years_experience),
    seniority: f.seniority,
    preferred_work_model: f.preferred_work_model,
    salary_expectation: num(f.salary_expectation)
  };
}
