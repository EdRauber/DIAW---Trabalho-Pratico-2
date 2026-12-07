export function texto(valor) {
  return typeof valor === 'string' ? valor.trim() : '';
}

export function senhaValida(senha) {
  return typeof senha === 'string' && senha.length >= 8 && senha.length <= 128;
}

export function interpretarDados(corpo) {
  const entrada = corpo ?? {};
  const cpf = texto(entrada.cpf);
  const dados = {
    nome: texto(entrada.nome),
    cpf: cpf.replace(/[.\-]/g, ''),
    rg: texto(entrada.rg),
    endereco: texto(entrada.endereco),
    profissao: texto(entrada.profissao),
    email: texto(entrada.email).toLowerCase(),
    vinculos: []
  };
  const erros = [];
  if (!/^(?:\d{11}|\d{3}\.\d{3}\.\d{3}-\d{2})$/.test(cpf)) {
    erros.push('Informe um CPF de 11 dígitos.');
  }
  if (entrada.vinculos !== undefined && (!Array.isArray(entrada.vinculos) || entrada.vinculos.length > 3)) {
    erros.push('Informe até três vínculos empregatícios.');
    return { dados, erros };
  }

  for (const [indice, vinculo] of (entrada.vinculos ?? []).entries()) {
    const empregador = texto(vinculo?.empregador);
    const rendimento = texto(vinculo?.rendimento);
    if (!empregador && !rendimento && vinculo && typeof vinculo === 'object' &&
        typeof vinculo.empregador === 'string' && typeof vinculo.rendimento === 'string') continue;

    if (!empregador || empregador.length > 120 || !/^\d{1,10}(?:[,.]\d{1,2})?$/.test(rendimento)) {
      erros.push(`No vínculo ${indice + 1}, preencha empregador e rendimento (como 1500,50).`);
      continue;
    }

    const [reais, centavos = ''] = rendimento.split(/[,.]/);
    dados.vinculos.push({
      empregador,
      rendimentoCentavos: Number(reais) * 100 + Number(centavos.padEnd(2, '0'))
    });
  }
  return { dados, erros };
}
