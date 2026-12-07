export const STATUS = Object.freeze({
  EM_ANALISE: 'EM_ANALISE', APROVADO: 'APROVADO', REPROVADO: 'REPROVADO',
  CANCELADO: 'CANCELADO', EM_EXECUCAO: 'EM_EXECUCAO', CONCLUIDO: 'CONCLUIDO'
});

export const compromissos = [STATUS.EM_ANALISE, STATUS.APROVADO, STATUS.EM_EXECUCAO];
export const pareceres = [STATUS.APROVADO, STATUS.REPROVADO];

export function erroHttp(status, mensagem) {
  return Object.assign(new Error(mensagem), { status, mensagemPublica: mensagem });
}

export function verificarId(id) {
  if (typeof id !== 'string' || !/^[\da-f]{24}$/i.test(id)) {
    throw erroHttp(422, 'Identificador inválido.');
  }
  return id;
}

function dataISO(valor) {
  if (typeof valor !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(valor)) return null;
  const data = new Date(valor + 'T00:00:00Z');
  return Number.isNaN(data.valueOf()) || data.toISOString().slice(0, 10) !== valor ? null : valor;
}

export function periodo(inicio, fim) {
  if (!dataISO(inicio) || !dataISO(fim) || fim <= inicio) {
    throw erroHttp(422, 'Informe datas válidas e um fim posterior ao início.');
  }
  return { inicio, fim };
}

export function dadosCredito(corpo) {
  const { valorCentavos, prazoMeses } = corpo ?? {};
  if (!Number.isSafeInteger(valorCentavos) || valorCentavos <= 0 ||
      !Number.isInteger(prazoMeses) || prazoMeses < 1 || prazoMeses > 120) {
    throw erroHttp(422, 'Informe valor positivo e prazo de 1 a 120 meses.');
  }
  return { valorCentavos, prazoMeses };
}
