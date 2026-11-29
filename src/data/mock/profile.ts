import type { Profile } from '@/types/jobhunter';

// Baseado no currículo. Sem contatos e sem remuneração: esses dados nunca vão para o git.
export const mockProfile: Profile = {
  name: 'Luiz Augusto Pinto de Oliveira',
  headline: 'Partner Marketing & Growth | Parcerias Estratégicas & Alianças | B2B SaaS',
  summary: 'Gera pipeline e receita previsíveis por meio de parceiros e alianças em B2B/SaaS.',
  languages: ['Português (nativo)', 'Inglês (avançado)'],
  skills: [
    'Partner Marketing & Ecosystems',
    'Cloud Alliances & Marketplaces',
    'MDF Management & Partner Pipeline Attribution',
    'Go-To-Market & Growth Strategy',
    'Data-driven Decision Making & Funnel Optimization',
    'AI-powered Marketing Workflows'
  ],
  targetRoles: ['Partner Marketing', 'Growth Marketing', 'Product Marketing / GTM'],
  targetSeniority: ['senior', 'coordinator'],
  workModels: ['remote', 'hybrid', 'onsite'],
  experiences: [
    { role: 'Partner Marketing – Partners & Alliances', company: 'Pipefy', period: 'Mai/2026 – Out/2026' },
    { role: 'Senior Growth & Performance', company: 'Assis', period: 'Ago/2024 – Jan/2026' },
    { role: 'Product Engineer – Focus on Growth', company: 'Brendi', period: 'Mai/2023 – Jul/2024' },
    { role: 'Coordenador de Growth', company: 'TerraMagna', period: 'Mai/2021 – Ago/2022' }
  ]
};
