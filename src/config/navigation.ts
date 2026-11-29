export interface NavItem {
  title: string;
  to: string;
  icon: string;
}

export interface NavGroup {
  title: string;
  items: NavItem[];
}

export const navigationGroups: NavGroup[] = [
  { title: 'Visão geral', items: [{ title: 'Painel', to: '/', icon: 'mdi-view-dashboard-outline' }] },
  {
    title: 'Vagas',
    items: [
      { title: 'Descoberta de vagas', to: '/jobs', icon: 'mdi-briefcase-search-outline' },
      { title: 'Pontuação', to: '/scoring', icon: 'mdi-scale-balance' },
      { title: 'Lista de interesse', to: '/shortlist', icon: 'mdi-star-outline' }
    ]
  },
  { title: 'Acompanhamento', items: [{ title: 'Candidaturas', to: '/applications', icon: 'mdi-view-column-outline' }] },
  {
    title: 'Comunicação',
    items: [
      { title: 'Gmail', to: '/gmail', icon: 'mdi-email-search-outline' },
      { title: 'Follow-ups', to: '/followups', icon: 'mdi-bell-outline' }
    ]
  },
  {
    title: 'Perfil e sistema',
    items: [
      { title: 'Perfil profissional', to: '/profile', icon: 'mdi-account-outline' },
      { title: 'Currículos e documentos', to: '/documents', icon: 'mdi-file-document-outline' },
      { title: 'Configurações', to: '/settings', icon: 'mdi-cog-outline' }
    ]
  }
];

export const navigationItems: NavItem[] = navigationGroups.flatMap((g) => g.items);
