export function FormularioLogin({ emailInicial, ocupado, aoEntrar, aoCadastrar }) {
  function enviar(evento) {
    evento.preventDefault();
    aoEntrar(Object.fromEntries(new FormData(evento.currentTarget)));
  }

  return (
    <section>
      <form onSubmit={enviar}>
        <label>
          Perfil
          <select name="perfil" defaultValue="CLIENTE">
            <option value="CLIENTE">Cliente</option>
            <option value="AGENTE">Agente</option>
          </select>
        </label>
        <label>
          E-mail
          <input name="email" type="email" defaultValue={emailInicial} required maxLength={254} autoComplete="username" />
        </label>
        <label>
          Senha
          <input name="senha" type="password" required maxLength={128} autoComplete="current-password" />
        </label>
        <button type="submit" disabled={ocupado}>Entrar</button>
      </form>
      <button type="button" className="secundario" id="abrir-cadastro" disabled={ocupado} onClick={aoCadastrar}>
        Criar uma conta
      </button>
    </section>
  );
}

const indicesVinculos = [0, 1, 2];

export function FormularioCliente({ cliente, ocupado, aoSalvar, aoVoltar }) {
  const editando = Boolean(cliente);

  function enviar(evento) {
    evento.preventDefault();
    const campos = new FormData(evento.currentTarget);
    const dados = {
      nome: campos.get('nome'),
      email: campos.get('email'),
      cpf: campos.get('cpf'),
      rg: campos.get('rg'),
      endereco: campos.get('endereco'),
      profissao: campos.get('profissao'),
      vinculos: indicesVinculos.map(indice => ({
        empregador: campos.get(`empregador-${indice}`),
        rendimento: campos.get(`rendimento-${indice}`)
      }))
    };
    if (!editando) dados.senha = campos.get('senha');
    aoSalvar(dados);
  }

  return (
    <form onSubmit={enviar}>
      <div className="campos">
        <label>Nome <input name="nome" defaultValue={cliente?.nome} required maxLength={120} autoComplete="name" /></label>
        <label>E-mail <input name="email" type="email" defaultValue={cliente?.email} required maxLength={254} autoComplete="email" /></label>
        <label>CPF <input name="cpf" defaultValue={cliente?.cpf} required maxLength={14} inputMode="numeric" /></label>
        <label>RG <input name="rg" defaultValue={cliente?.rg} required maxLength={30} /></label>
        <label className="linha-inteira">Endereço <input name="endereco" defaultValue={cliente?.endereco} required maxLength={240} autoComplete="street-address" /></label>
        <label>Profissão <input name="profissao" defaultValue={cliente?.profissao} required maxLength={120} /></label>
        {!editando && (
          <label>Senha <input name="senha" type="password" required minLength={8} maxLength={128} autoComplete="new-password" /></label>
        )}
      </div>

      <fieldset>
        <legend>Vínculos empregatícios</legend>
        <p className="ajuda">Preencha até três vínculos. Informe valores como 1500,50.</p>
        {indicesVinculos.map(indice => {
          const vinculo = cliente?.vinculos[indice];
          const rendimento = vinculo ? (vinculo.rendimentoCentavos / 100).toFixed(2).replace('.', ',') : '';
          return (
            <div className="campos vinculo" key={indice}>
              <label>
                Empregador {indice + 1}
                <input name={`empregador-${indice}`} defaultValue={vinculo?.empregador} maxLength={120} />
              </label>
              <label>
                Rendimento {indice + 1} (R$)
                <input name={`rendimento-${indice}`} defaultValue={rendimento} maxLength={13} inputMode="decimal" />
              </label>
            </div>
          );
        })}
      </fieldset>

      <div className="acoes">
        <button type="submit" disabled={ocupado}>{editando ? 'Salvar alterações' : 'Criar conta'}</button>
        {!editando && (
          <button type="button" className="secundario" disabled={ocupado} onClick={aoVoltar}>Voltar ao login</button>
        )}
      </div>
    </form>
  );
}

export function AcoesConta({ ocupado, aoSair, aoExcluir }) {
  function excluir(evento) {
    evento.preventDefault();
    aoExcluir(new FormData(evento.currentTarget).get('senha'));
  }

  return (
    <div id="conta">
      <button type="button" className="secundario" disabled={ocupado} onClick={aoSair}>Sair</button>
      <details>
        <summary>Excluir minha conta</summary>
        <form id="exclusao" onSubmit={excluir}>
          <p className="ajuda">A conta será desativada e você perderá o acesso.</p>
          <label>Confirme sua senha <input required name="senha" type="password" maxLength={128} autoComplete="current-password" /></label>
          <button className="perigo" type="submit" disabled={ocupado}>Confirmar exclusão</button>
        </form>
      </details>
    </div>
  );
}
