import type { CriteriaInput } from '@/domain/scoring';

export type JobSource = 'greenhouse' | 'lever' | 'ashby' | 'manual';
export type WorkModel = 'remote' | 'hybrid' | 'onsite';
export type Seniority = 'senior' | 'coordinator' | 'manager';

export interface Job {
  id: string;
  title: string;
  company: string;
  source: JobSource;
  workModel: WorkModel;
  seniority: Seniority;
  location: string;
  postedAt: string;
  status: string;
  url: string;
  criteria: CriteriaInput;
}

export interface Followup {
  id: string;
  jobId: string;
  title: string;
  dueDate: string;
  done: boolean;
}

export interface Profile {
  name: string;
  headline: string;
  summary: string;
  languages: string[];
  skills: string[];
  targetRoles: string[];
  targetSeniority: Seniority[];
  workModels: WorkModel[];
  experiences: { role: string; company: string; period: string }[];
}
