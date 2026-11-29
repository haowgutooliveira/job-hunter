import { describe, it, expect, beforeEach } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import { createVuetify } from 'vuetify';
import { createPinia, setActivePinia } from 'pinia';
import ApplicationsBoard from '@/components/shared/ApplicationsBoard.vue';
import Snackbar from '@/components/Snackbar.vue';
import { useSnackbarStore } from '@/store/snackbarStore';
import { mockJobs } from '@/data/mock';

const body = () => document.body;
let pinia: ReturnType<typeof createPinia>;

async function setup() {
  const w = mount(ApplicationsBoard, { props: { jobs: mockJobs }, global: { plugins: [createVuetify(), pinia] }, attachTo: document.body });
  await flushPromises();
  return w;
}
const colCount = (w: any, code: string) => w.find(`#col-${code}`).find('.v-chip').text();

async function moveFirstOf(w: any, fromCode: string, toCode: string) {
  const col = w.findAll('[data-testid="kanban-column"]').find((c: any) => c.attributes('aria-labelledby') === `col-${fromCode}`);
  await col.find('[data-testid="move-button"]').trigger('click');
  await flushPromises();
  const item = body().querySelector(`[data-testid="move-${toCode}"]`) as HTMLElement;
  expect(item).toBeTruthy();
  item.click();
  await flushPromises();
}

beforeEach(() => {
  document.body.innerHTML = '';
  pinia = createPinia();
  setActivePinia(pinia);
});

describe('mover status (UX-05)', () => {
  it('move pelo menu, sem arrastar, e avisa com "Desfazer"', async () => {
    const w = await setup();
    const before = Number(colCount(w, 'PREPARING'));
    await moveFirstOf(w, 'DISCOVERED', 'PREPARING');
    expect(Number(colCount(w, 'PREPARING'))).toBe(before + 1);
    const s = useSnackbarStore();
    expect(s.showSnackbar).toBe(true);
    expect(s.action?.label).toBe('Desfazer');
  });

  it('desfazer restaura o status anterior', async () => {
    const w = await setup();
    const before = Number(colCount(w, 'DISCOVERED'));
    await moveFirstOf(w, 'DISCOVERED', 'PREPARING');
    expect(Number(colCount(w, 'DISCOVERED'))).toBe(before - 1);
    useSnackbarStore().runAction();
    await flushPromises();
    expect(Number(colCount(w, 'DISCOVERED'))).toBe(before);
  });

  it.each(['REJECTED', 'WITHDRAWN'])('%s exige confirmação; cancelar não move', async (code) => {
    const w = await setup();
    const before = Number(colCount(w, code));
    await moveFirstOf(w, 'DISCOVERED', code);
    expect(body().querySelector('[data-testid="confirm-dialog"]')).toBeTruthy();
    expect(Number(colCount(w, code))).toBe(before);
    (body().querySelector('[data-testid="confirm-cancel"]') as HTMLElement).click();
    await flushPromises();
    expect(Number(colCount(w, code))).toBe(before);
    expect(useSnackbarStore().showSnackbar).toBe(false);
  });

  it('confirmar move e permite desfazer', async () => {
    const w = await setup();
    const before = Number(colCount(w, 'REJECTED'));
    await moveFirstOf(w, 'DISCOVERED', 'REJECTED');
    (body().querySelector('[data-testid="confirm-ok"]') as HTMLElement).click();
    await flushPromises();
    expect(Number(colCount(w, 'REJECTED'))).toBe(before + 1);
    useSnackbarStore().runAction();
    await flushPromises();
    expect(Number(colCount(w, 'REJECTED'))).toBe(before);
  });

  it('status sem confirmação (ex.: PREPARING) não abre diálogo', async () => {
    const w = await setup();
    await moveFirstOf(w, 'DISCOVERED', 'PREPARING');
    expect(body().querySelector('[data-testid="confirm-dialog"]')).toBeNull();
  });

  it('botão de mover tem nome acessível', async () => {
    const w = await setup();
    expect(w.find('[data-testid="move-button"]').attributes('aria-label')).toMatch(/^Mover .+ para outro status$/);
  });
});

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
