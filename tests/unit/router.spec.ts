import { describe, it, expect, vi, afterEach } from 'vitest';
import { router } from '@/router';

window.scrollTo = vi.fn() as any; // jsdom não implementa
afterEach(() => vi.restoreAllMocks());

describe('rotas sem login (CF-03)', () => {
  it('navegar para / abre o Dashboard sem redirecionar nem chamar /api/me', async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);
    const xhrSpy = vi.spyOn(XMLHttpRequest.prototype, 'open');
    await router.push('/');
    await router.isReady();
    expect(router.currentRoute.value.name).toBe('Dashboard');
    expect(router.currentRoute.value.fullPath).toBe('/');
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(xhrSpy).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });

  it('não existem rotas de Login nem Register', () => {
    const names = router.getRoutes().map((r) => r.name);
    expect(names).not.toContain('Login');
    expect(names).not.toContain('Register');
  });
});

describe('rota inexistente (CI-04)', () => {
  it.each(['/nao-existe', '/auth/login', '/jobs/x/y/z'])('%s cai na página NotFound', async (path) => {
    const resolved = router.resolve(path);
    expect(resolved.matched).toHaveLength(1);
    expect(resolved.matched[0].path).toBe('/:pathMatch(.*)*');
    const mod = await (resolved.matched[0].components!.default as () => Promise<any>)();
    expect(mod.default.__file ?? '').toContain('NotFound');
  });
});

import { mount } from '@vue/test-utils';
import { createVuetify } from 'vuetify';
import NotFound from '@/views/pages/NotFound.vue';

describe('página NotFound', () => {
  it('está em pt-BR e oferece voltar ao início', () => {
    const w = mount(NotFound, { global: { plugins: [createVuetify(), router] } });
    expect(w.find('h1').text()).toBe('404');
    expect(w.text()).toContain('Página não encontrada');
    expect(w.text()).toContain('Voltar ao início');
  });
});
