const status = {
  EM_ANALISE: 'Em análise',
  APROVADO: 'Aprovado',
  REPROVADO: 'Reprovado',
  CANCELADO: 'Cancelado',
  EM_EXECUCAO: 'Contrato em execução',
  CONCLUIDO: 'Concluído'
};

const moeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const formatarData = data => data.split('-').reverse().join('/');
const nomeCarro = carro => `${carro.marca} ${carro.modelo} · ${carro.placa}`;

export function FormularioPedido({ carros, pedido, ocupado, aoSalvar, aoVoltar }) {
  function enviar(evento) {
    evento.preventDefault();
    aoSalvar(Object.fromEntries(new FormData(evento.currentTarget)));
  }

  return (
    <form onSubmit={enviar}>
      <label>
        Automóvel
        <select name="automovel" required defaultValue={pedido?.automovel?._id ?? ''}>
          <option value="" disabled>Escolha um automóvel</option>
          {carros.map(carro => <option value={carro._id} key={carro._id}>{nomeCarro(carro)} ({carro.ano})</option>)}
        </select>
      </label>
      <div className="campos">
        <label>Início <input name="inicio" type="date" defaultValue={pedido?.inicio} required /></label>
        <label>Fim <input name="fim" type="date" defaultValue={pedido?.fim} required /></label>
      </div>
      <div className="acoes">
        <button type="submit" disabled={ocupado || carros.length === 0}>{pedido ? 'Salvar pedido' : 'Criar pedido'}</button>
        {aoVoltar && <button className="secundario" type="button" disabled={ocupado} onClick={aoVoltar}>Voltar</button>}
      </div>
    </form>
  );
}

function Avaliar({ enviar, ocupado }) {
  return (
    <form onSubmit={evento => {
      evento.preventDefault();
      enviar(Object.fromEntries(new FormData(evento.currentTarget)));
    }}>
      <label>
        Parecer
        <select name="parecer" required defaultValue="">
          <option value="" disabled>Escolha o parecer</option>
          <option value="APROVADO">Aprovar</option>
          <option value="REPROVADO">Reprovar</option>
        </select>
      </label>
      <label>Justificativa <textarea name="justificativa" required maxLength={1000} rows={3} /></label>
      <button type="submit" disabled={ocupado}>Registrar avaliação</button>
    </form>
  );
}

function FormularioCredito({ credito, ocupado, enviar }) {
  return (
    <form onSubmit={evento => {
      evento.preventDefault();
      const campos = new FormData(evento.currentTarget);
      const valor = campos.get('valor').replace(',', '.');
      const [inteira, fracao = ''] = valor.split('.');
      enviar({
        valorCentavos: Number(inteira) * 100 + Number(fracao.padEnd(2, '0')),
        prazoMeses: Number(campos.get('prazoMeses')),
        situacao: campos.get('situacao') ?? 'ATIVO'
      });
    }}>
      <div className="campos">
        <label>
          Valor financiado (R$)
          <input name="valor" inputMode="decimal" pattern="[0-9]{1,10}([,.][0-9]{1,2})?" required
            defaultValue={credito ? (credito.valorCentavos / 100).toFixed(2) : undefined} />
        </label>
        <label>Prazo em meses <input type="number" name="prazoMeses" min={1} max={120} required defaultValue={credito?.prazoMeses} /></label>
      </div>
      {credito && <label>Situação <select name="situacao"><option value="ATIVO">Ativo</option><option value="QUITADO">Quitado</option></select></label>}
      <button type="submit" disabled={ocupado}>{credito ? 'Salvar contrato' : 'Conceder crédito'}</button>
    </form>
  );
}

export function Pedido({ pedido, conta, ocupado, executar, editar }) {
  const cliente = conta.perfil === 'CLIENTE';
  const id = pedido._id;
  const base = `/pedidos/${id}`;
  const analise = pedido.status === 'EM_ANALISE';
  const aprovado = pedido.status === 'APROVADO';
  const execucao = pedido.status === 'EM_EXECUCAO';
  const terminou = execucao && pedido.fim <= new Date().toISOString().slice(0, 10);
  const credito = pedido.credito;
  return (
    <article className="registro">
      <h3>{pedido.automovel ? nomeCarro(pedido.automovel) : 'Automóvel indisponível'}</h3>
      <p>{formatarData(pedido.inicio)} a {formatarData(pedido.fim)} · <strong>{status[pedido.status]}</strong></p>
      {!cliente && <p>Cliente: {pedido.cliente?.nome ?? 'Cadastro indisponível'}</p>}
      {!cliente && analise && (
        <>
          {pedido.cliente?.vinculos?.length ? (
            <ul>{pedido.cliente.vinculos.map((v, i) => <li key={i}>{v.empregador} · {moeda.format(v.rendimentoCentavos / 100)}</li>)}</ul>
          ) : <p>Cliente sem vínculos empregatícios informados.</p>}
          <Avaliar ocupado={ocupado} enviar={dados => executar(`${base}/avaliacao`, 'POST', dados, 'Avaliação registrada.')} />
        </>
      )}
      {pedido.avaliacao && <p><strong>Parecer de {pedido.avaliacao.agente?.nome ?? 'agente'}</strong>: {pedido.avaliacao.justificativa}</p>}
      {credito && (
        <p><strong>Crédito</strong> · {credito.banco?.nome ?? 'Banco'} · {moeda.format(credito.valorCentavos / 100)} em {credito.prazoMeses} meses · {credito.situacao}</p>
      )}
      {conta.tipo === 'BANCO' && ((execucao && !credito) || credito?.situacao === 'ATIVO') && (
        <details>
          <summary>{credito ? 'Gerenciar contrato de crédito' : 'Vincular contrato de crédito'}</summary>
          <FormularioCredito credito={credito} ocupado={ocupado} enviar={dados => executar(`${base}/credito`, credito ? 'PUT' : 'POST', dados, 'Crédito atualizado.')} />
          {credito && <button className="perigo" type="button" disabled={ocupado} onClick={() => {
            if (window.confirm('Cancelar este contrato de crédito?')) executar(`${base}/credito`, 'DELETE', undefined, 'Crédito cancelado.');
          }}>Cancelar crédito</button>}
        </details>
      )}
      {cliente && (
        <div className="acoes">
          {analise && <button type="button" className="secundario" disabled={ocupado} onClick={() => editar(pedido)}>Editar pedido</button>}
          {aprovado && <button type="button" disabled={ocupado} onClick={() => executar(`${base}/confirmacao`, 'PATCH', undefined, 'Execução confirmada.')}>Confirmar execução</button>}
          {terminou && <button type="button" disabled={ocupado} onClick={() => executar(`${base}/conclusao`, 'PATCH', undefined, 'Aluguel concluído.')}>Concluir aluguel</button>}
          {(analise || aprovado) && (
            <button type="button" className="secundario" disabled={ocupado} onClick={() => {
              if (window.confirm('Cancelar este pedido?')) executar(`${base}/cancelamento`, 'PATCH', undefined, 'Pedido cancelado.');
            }}>Cancelar pedido</button>
          )}
        </div>
      )}
    </article>
  );
}
