import { describe, it, expect } from 'vitest';
import { navigationGroups, navigationItems } from '@/config/navigation';
import PrivateRoutes from '@/router/private';

describe('navegação JobHunter', () => {
  it('tem 10 rotas em 5 grupos', () => {
    expect(navigationGroups).toHaveLength(5);
    expect(navigationItems).toHaveLength(10);
  });

  it('todo item aponta para uma rota existente no router', () => {
    const paths = PrivateRoutes.children.map((r) => r.path);
    for (const item of navigationItems) expect(paths).toContain(item.to);
  });

  it('rotas esperadas existem', () => {
    const tos = navigationItems.map((i) => i.to);
    expect(tos).toEqual(
      expect.arrayContaining(['/', '/jobs', '/scoring', '/shortlist', '/applications', '/gmail', '/followups', '/profile', '/documents', '/settings'])
    );
  });

  it('títulos são únicos, em pt-BR e sem subheader repetido', () => {
    const titles = navigationItems.map((i) => i.title);
    expect(new Set(titles).size).toBe(titles.length);
    for (const g of navigationGroups) expect(titles).not.toContain(g.title);
  });

  it('não expõe itens de demonstração do template', () => {
    const tos = navigationItems.map((i) => i.to);
    for (const demo of ['/chat', '/widget/card', '/form', '/user-table', '/Chart', '/auth/login']) {
      expect(tos).not.toContain(demo);
    }
  });
});
