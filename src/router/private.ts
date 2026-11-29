const PrivateRoutes = {
  path: '/',
  name: 'Home',
  component: () => import('@/layouts/DefaultLayout.vue'),
  children: [
    {
      name: 'Dashboard',
      path: '/',
      meta: { title: 'Painel' },
      component: () => import('@/views/dashboard/IndexView.vue')
    },
    {
      name: 'Jobs',
      path: '/jobs',
      meta: { title: 'Descoberta de vagas' },
      component: () => import('@/views/jobs/JobsView.vue')
    },
    {
      name: 'Scoring',
      path: '/scoring',
      meta: { title: 'Pontuação' },
      component: () => import('@/views/scoring/ScoringView.vue')
    },
    {
      name: 'Shortlist',
      path: '/shortlist',
      meta: { title: 'Lista de interesse' },
      component: () => import('@/views/shortlist/ShortlistView.vue')
    },
    {
      name: 'Applications',
      path: '/applications',
      meta: { title: 'Candidaturas' },
      component: () => import('@/views/applications/ApplicationsView.vue')
    },
    {
      name: 'Gmail',
      path: '/gmail',
      meta: { title: 'Gmail' },
      component: () => import('@/views/gmail/GmailView.vue')
    },
    {
      name: 'Followups',
      path: '/followups',
      meta: { title: 'Follow-ups' },
      component: () => import('@/views/followups/FollowupsView.vue')
    },
    {
      name: 'Profile',
      path: '/profile',
      meta: { title: 'Perfil profissional' },
      component: () => import('@/views/profile/ProfileView.vue')
    },
    {
      name: 'Documents',
      path: '/documents',
      meta: { title: 'Currículos e documentos' },
      component: () => import('@/views/documents/DocumentsView.vue')
    },
    {
      name: 'Setting',
      path: '/settings',
      meta: { title: 'Configurações' },
      component: () => import('@/views/setting/SettingView.vue')
    }
  ]
};

export default PrivateRoutes;
