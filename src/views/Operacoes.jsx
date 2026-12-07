import { useEffect, useState } from 'react';
import { requisitar } from './api.js';
import { FormularioPedido, Pedido } from './Pedidos.jsx';
import { FormularioAutomovel, ListaFrota } from './Frota.jsx';

const vazio = { carros: [], pedidos: [], donos: [] };

async function consultar(perfil, signal) {
  const [carros, pedidos, donos] = await Promise.all([
    requisitar('/automoveis', { signal }),
    requisitar('/pedidos', { signal }),
    perfil === 'AGENTE' ? requisitar('/automoveis/proprietarios', { signal }) : []
  ]);
  return { carros, pedidos, donos };
}

export default function Operacoes({ conta, escrever }) {
  const [dados, setDados] = useState(vazio);
  const [ocupado, setOcupado] = useState(false);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [mensagem, setMensagem] = useState('');
  const [pedidoEditando, setPedidoEditando] = useState(null);
  const [carroEditando, setCarroEditando] = useState(null);
  const [revisao, setRevisao] = useState(0);
  const agente = conta.perfil === 'AGENTE';

  useEffect(() => {
    const controle = new AbortController();
    consultar(conta.perfil, controle.signal)
      .then(setDados)
      .catch(falha => {
        if (!controle.signal.aborted) setErro(falha.message);
      })
      .finally(() => {
        if (!controle.signal.aborted) setCarregando(false);
      });
    return () => controle.abort();
  }, [conta.perfil]);

  async function executar(caminho, metodo, corpo, confirmacao) {
    if (ocupado) return;
    setOcupado(true);
    setErro('');
    setMensagem('');
    try {
      await escrever(caminho, metodo, corpo);
      setMensagem(confirmacao);
      setPedidoEditando(null);
      setCarroEditando(null);
      setRevisao(valor => valor + 1);
      setDados(await consultar(conta.perfil));
    } catch (falha) {
      setErro(falha.message);
    } finally {
      setOcupado(false);
    }
  }

  async function atualizarListas() {
    setOcupado(true);
    setErro('');
    try {
      setDados(await consultar(conta.perfil));
    } catch (falha) {
      setErro(falha.message);
    } finally {
      setOcupado(false);
    }
  }

  return (
    <section className="operacoes">
      <div className="linha-titulo">
        <h2>{agente ? 'Pedidos e avaliações' : 'Meus pedidos'}</h2>
        <button className="secundario" type="button" disabled={ocupado || carregando} onClick={atualizarListas}>Atualizar listas</button>
      </div>
      <p role="status">{carregando ? 'Carregando pedidos e veículos…' : mensagem}</p>
      {erro && <p className="erro" role="alert">{erro}</p>}
      {!carregando && (
        <>
          {!agente && (
            <section className="registro">
              <h3>{pedidoEditando ? 'Editar pedido' : 'Novo pedido'}</h3>
              {!dados.carros.length && <p>Nenhum automóvel cadastrado na frota ativa.</p>}
              <FormularioPedido key={pedidoEditando?._id ?? revisao} carros={dados.carros} pedido={pedidoEditando}
                ocupado={ocupado}
                aoSalvar={corpo => executar(pedidoEditando ? `/pedidos/${pedidoEditando._id}` : '/pedidos',
                  pedidoEditando ? 'PUT' : 'POST', corpo, pedidoEditando ? 'Pedido atualizado.' : 'Pedido enviado para avaliação.')}
                aoVoltar={pedidoEditando ? () => setPedidoEditando(null) : null} />
            </section>
          )}
          {!dados.pedidos.length && <p>{agente ? 'Nenhum pedido disponível para seu perfil.' : 'Você ainda não tem pedidos.'}</p>}
          {dados.pedidos.map(pedido => (
            <Pedido key={`${pedido._id}-${revisao}`} pedido={pedido} conta={conta} ocupado={ocupado} executar={executar} editar={setPedidoEditando} />
          ))}
          {agente && (
            <section className="operacoes">
              <h2>Frota</h2>
              <section className="registro">
                <h3>{carroEditando ? 'Editar automóvel' : 'Novo automóvel'}</h3>
                <FormularioAutomovel key={carroEditando?._id ?? revisao} carro={carroEditando} donos={dados.donos} ocupado={ocupado}
                  salvar={corpo => executar(carroEditando ? `/automoveis/${carroEditando._id}` : '/automoveis',
                    carroEditando ? 'PUT' : 'POST', corpo, carroEditando ? 'Automóvel atualizado.' : 'Automóvel cadastrado.')}
                  voltar={() => setCarroEditando(null)} />
              </section>
              {!dados.carros.length && <p>Nenhum automóvel cadastrado.</p>}
              <ListaFrota carros={dados.carros} donos={dados.donos} ocupado={ocupado} editar={setCarroEditando}
                excluir={id => executar(`/automoveis/${id}`, 'DELETE', undefined, 'Automóvel desativado.')} />
            </section>
          )}
        </>
      )}
    </section>
  );
}
