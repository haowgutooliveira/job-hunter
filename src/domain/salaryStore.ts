// Pretensão salarial: entrada em runtime, guardada só no localStorage do navegador.
// Nunca vai para código, mocks, testes ou docs versionados.
export const SALARY_STORAGE_KEY = 'jobhunter.salaryExpectation';

function storage(): Storage | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

export function loadSalary(): string {
  try {
    return storage()?.getItem(SALARY_STORAGE_KEY) ?? '';
  } catch {
    return '';
  }
}

/** Retorna false quando o navegador não permite gravar (ex.: janela privada). */
export function saveSalary(value: string): boolean {
  const s = storage();
  if (!s) return false;
  try {
    const v = value.trim();
    if (v) s.setItem(SALARY_STORAGE_KEY, v);
    else s.removeItem(SALARY_STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
}
