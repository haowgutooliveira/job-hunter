import { describe, it, expect } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import { createVuetify } from 'vuetify';
import { createPinia, setActivePinia } from 'pinia';
import Snackbar from '@/components/Snackbar.vue';
import { useSnackbarStore } from '@/store/snackbarStore';

const body = () => document.body;
const pinia = createPinia();
setActivePinia(pinia);

describe('Snackbar com ação', () => {
  it('mostra o botão Desfazer e executa o handler', async () => {
    let called = 0;
    const w = mount(Snackbar, { global: { plugins: [createVuetify(), pinia] }, attachTo: document.body });
    useSnackbarStore().showMessage('ok', 'success', { label: 'Desfazer', handler: () => called++ });
    await flushPromises();
    const btn = body().querySelector('[data-testid="snackbar-action"]') as HTMLElement;
    expect(btn.textContent).toContain('Desfazer');
    btn.click();
    expect(called).toBe(1);
    w.unmount();
  });
});
