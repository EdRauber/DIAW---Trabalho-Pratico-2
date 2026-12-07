export function FormularioAutomovel({ carro, donos, ocupado, salvar, voltar }) {
  function enviar(evento) {
    evento.preventDefault();
    const dados = Object.fromEntries(new FormData(evento.currentTarget));
    const [donoTipo, donoId] = dados.proprietario.split(':');
    salvar({
      marca: dados.marca, modelo: dados.modelo, ano: Number(dados.ano),
      placa: dados.placa, matricula: dados.matricula, donoTipo, donoId
    });
  }

  return (
    <form onSubmit={enviar}>
      <div className="campos">
        <label>Marca <input name="marca" required maxLength={60} defaultValue={carro?.marca} /></label>
        <label>Modelo <input name="modelo" required maxLength={80} defaultValue={carro?.modelo} /></label>
        <label>Ano <input name="ano" required type="number" min={1886} max={new Date().getFullYear() + 1} defaultValue={carro?.ano} /></label>
        <label>Placa <input name="placa" required maxLength={10} defaultValue={carro?.placa} /></label>
        <label>Matrícula <input name="matricula" required maxLength={50} defaultValue={carro?.matricula} /></label>
        <label>
          Proprietário
          <select name="proprietario" required defaultValue={carro ? `${carro.donoTipo}:${carro.donoId}` : ''}>
            <option value="" disabled>Escolha um cadastro</option>
            {donos.map(dono => <option key={dono._id} value={`${dono.donoTipo}:${dono._id}`}>{dono.nome} · {dono.tipo ?? 'CLIENTE'}</option>)}
          </select>
        </label>
      </div>
      <div className="acoes">
        <button type="submit" disabled={ocupado || donos.length === 0}>{carro ? 'Salvar automóvel' : 'Cadastrar automóvel'}</button>
        {carro && <button type="button" className="secundario" disabled={ocupado} onClick={voltar}>Voltar</button>}
      </div>
    </form>
  );
}

export function ListaFrota({ carros, donos, ocupado, editar, excluir }) {
  return carros.map(carro => {
    const dono = donos.find(item => item._id === carro.donoId && item.donoTipo === carro.donoTipo);
    return (
      <article className="registro" key={carro._id}>
        <h3>{carro.marca} {carro.modelo}</h3>
        <p>{carro.ano} · {carro.placa} · Matrícula {carro.matricula}</p>
        <p>{dono?.nome ?? 'Proprietário desativado'} · {carro.ativo ? 'Ativo' : 'Desativado'}</p>
        {carro.ativo && (
          <div className="acoes">
            <button type="button" className="secundario" disabled={ocupado} onClick={() => editar(carro)}>Editar automóvel</button>
            <button type="button" className="perigo" disabled={ocupado} onClick={() => {
              if (window.confirm('Excluir este automóvel da frota ativa?')) excluir(carro._id);
            }}>Excluir automóvel</button>
          </div>
        )}
      </article>
    );
  });
}
