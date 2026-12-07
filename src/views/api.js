export class ErroApi extends Error {
  constructor(mensagem, status) {
    super(mensagem);
    this.status = status;
  }
}

export async function requisitar(caminho, { metodo = 'GET', dados, csrf, signal } = {}) {
  const headers = { Accept: 'application/json' };
  if (metodo !== 'GET') headers['X-CSRF-Token'] = csrf;
  if (dados !== undefined) headers['Content-Type'] = 'application/json';

  const resposta = await fetch(`/api${caminho}`, {
    method: metodo,
    headers,
    body: dados === undefined ? undefined : JSON.stringify(dados),
    signal
  });
  if (resposta.status === 204) return;

  const tipo = resposta.headers.get('Content-Type');
  const corpo = tipo?.includes('application/json') ? await resposta.json() : null;
  if (!resposta.ok || corpo === null) {
    throw new ErroApi(corpo?.erro ?? 'O servidor não respondeu como esperado.', resposta.status);
  }
  return corpo;
}
