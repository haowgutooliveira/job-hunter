export type ErrorContext = 'job' | 'job-delete' | 'application' | 'document' | 'profile' | 'setting' | 'company-source' | 'job-search' | 'job-import';

export interface ApiError {
  status: number;
  code: string;
  message: string;
  fieldErrors: Record<string, string>;
}

const isApiError = (e: any): e is ApiError => !!e && typeof e === 'object' && 'fieldErrors' in e && 'code' in e && !('response' in e);

function conflictMessage(ctx?: ErrorContext): string {
  if (ctx === 'job') return 'Vaga duplicada: já existe uma vaga com esta URL ou identificador.';
  if (ctx === 'job-delete') return 'Esta vaga tem candidatura e não pode ser excluída.';
  if (ctx === 'application') return 'Já existe candidatura para esta vaga.';
  if (ctx === 'company-source') return 'Esta empresa já está cadastrada (mesma fonte e token).';
  return 'Conflito: o registro já existe ou está em uso.';
}

function fieldErrorsOf(detail: unknown): Record<string, string> {
  const out: Record<string, string> = {};
  if (Array.isArray(detail)) {
    for (const d of detail) {
      const field = Array.isArray(d?.loc) ? String(d.loc[d.loc.length - 1]) : null;
      if (field && !(field in out)) out[field] = String(d?.msg ?? 'Valor inválido');
    }
  }
  return out;
}

/** Converte qualquer erro de chamada à API em um objeto único, com mensagem em pt-BR. */
export function toApiError(err: unknown, ctx?: ErrorContext): ApiError {
  if (isApiError(err)) return err;
  const res = (err as any)?.response;
  if (!res) {
    return { status: 0, code: 'NETWORK', message: 'Não foi possível conectar ao servidor. Verifique se o backend está em execução.', fieldErrors: {} };
  }
  const status: number = res.status;
  const code: string = res.data?.code ?? 'ERROR';
  let message: string;
  if (code === 'SEARCH_IN_PROGRESS') message = 'Já existe uma busca em andamento. Aguarde ela terminar.';
  else if (code === 'SOURCE_UNAVAILABLE') message = 'A fonte da vaga está indisponível. Tente novamente mais tarde.';
  else if (ctx === 'job-import' && status === 422) message = 'URL não suportada. Use um link de vaga do Greenhouse, Lever ou Ashby.';
  else if (ctx === 'job-import' && status === 404) message = 'Vaga não encontrada no board da empresa.';
  else if (status === 409) message = conflictMessage(ctx);
  else if (status === 413) message = 'Arquivo muito grande para envio.';
  else if (status === 415) message = 'Formato de arquivo não permitido (use pdf, docx, md ou txt).';
  else if (status === 404) message = 'Registro não encontrado.';
  else if (status === 422) message = 'Dados inválidos. Revise os campos.';
  else message = 'Erro inesperado no servidor. Tente novamente.';
  return { status, code, message, fieldErrors: status === 422 ? fieldErrorsOf(res.data?.detail) : {} };
}
