import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import { createVuetify } from 'vuetify';
import SalaryField from '@/components/shared/SalaryField.vue';
import ProfileView from '@/views/profile/ProfileView.vue';
import { SALARY_STORAGE_KEY } from '@/domain/salaryStore';
import { mockProfile, mockJobs } from '@/data/mock';

const FAKE = 'valor-de-teste';
const mountIt = (c: any = SalaryField) => mount(c, { global: { plugins: [createVuetify()] } });

beforeEach(() => localStorage.clear());
afterEach(() => vi.restoreAllMocks());

describe('Pretensão salarial (CF-09)', () => {
  it('salvar grava só no localStorage, sem chamadas de rede', async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);
    const w = mountIt();
    await w.find('[data-testid="salary-input"] input').setValue(FAKE);
    await w.find('[data-testid="salary-save"]').trigger('click');
    expect(localStorage.getItem(SALARY_STORAGE_KEY)).toBe(FAKE);
    expect(localStorage.length).toBe(1);
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(w.find('[data-testid="salary-saved"]').exists()).toBe(true);
    vi.unstubAllGlobals();
  });

  it('carrega o valor já salvo e salvar vazio remove a chave', async () => {
    localStorage.setItem(SALARY_STORAGE_KEY, FAKE);
    const w = mountIt();
    expect((w.find('[data-testid="salary-input"] input').element as HTMLInputElement).value).toBe(FAKE);
    await w.find('[data-testid="salary-input"] input').setValue('');
    await w.find('[data-testid="salary-save"]').trigger('click');
    expect(localStorage.getItem(SALARY_STORAGE_KEY)).toBeNull();
  });

  it('mocks não têm campo de pretensão salarial', () => {
    const dump = JSON.stringify([mockProfile, mockJobs]).toLowerCase();
    expect(dump).not.toMatch(/salary|pretens|sal[aá]rio/);
  });

  it('aparece na página de perfil', async () => {
    const w = mountIt(ProfileView);
    await flushPromises();
    expect(w.find('[data-testid="salary-input"]').exists()).toBe(true);
  });
});

describe('localStorage indisponível (CI-05)', () => {
  it('leitura que lança erro não quebra a renderização', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    const w = mountIt(ProfileView);
    expect(w.find('[data-testid="salary-input"]').exists()).toBe(true);
  });

  it('gravação que lança erro mostra aviso e não quebra', async () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota');
    });
    const w = mountIt();
    await w.find('[data-testid="salary-input"] input').setValue(FAKE);
    await w.find('[data-testid="salary-save"]').trigger('click');
    expect(w.find('[data-testid="salary-unavailable"]').attributes('role')).toBe('alert');
  });
});
