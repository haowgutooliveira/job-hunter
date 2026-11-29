import { describe, it, expect } from 'vitest';
import { mount } from '@vue/test-utils';
import { createVuetify } from 'vuetify';
import PageState from '@/components/shared/PageState.vue';

const m = (props: any, slot = '<p id="conteudo">dados</p>') =>
  mount(PageState, { props, slots: { default: slot }, global: { plugins: [createVuetify()] } });

describe('PageState', () => {
  it('loading mostra skeleton, aria-busy e esconde o conteúdo', () => {
    const w = m({ state: 'loading' });
    expect(w.find('[aria-busy="true"]').exists()).toBe(true);
    expect(w.find('#conteudo').exists()).toBe(false);
  });

  it('vazio mostra mensagem e ação sugerida', () => {
    const w = m({ state: 'empty', emptyMessage: 'Nenhuma vaga ainda', emptyHint: 'Use Buscar vagas quando disponível' });
    expect(w.text()).toContain('Nenhuma vaga ainda');
    expect(w.text()).toContain('Use Buscar vagas quando disponível');
    expect(w.find('#conteudo').exists()).toBe(false);
  });

  it('erro usa role=alert e o botão Tentar novamente emite retry', async () => {
    const w = m({ state: 'error', errorMessage: 'Não foi possível carregar as vagas.' });
    expect(w.find('[role="alert"]').text()).toContain('Não foi possível carregar as vagas.');
    await w.findAll('button').find((b) => b.text().includes('Tentar novamente'))!.trigger('click');
    expect(w.emitted('retry')).toHaveLength(1);
  });

  it('ready renderiza o slot sem alertas', () => {
    const w = m({ state: 'ready' });
    expect(w.find('#conteudo').exists()).toBe(true);
    expect(w.find('[role="alert"]').exists()).toBe(false);
  });
});
