import { useEffect, useRef, useState } from 'react';
import { ErroApi, requisitar } from './api.js';
import Operacoes from './Operacoes.jsx';
import { AcoesConta, FormularioCliente, FormularioLogin } from './formularios.jsx';

const titulos = {
  carregando: 'Acesso do cliente',
  falha: 'Acesso do cliente',
  login: 'Acesso do cliente',
  cadastro: 'Criar conta',
  perfil: 'Painel do cliente', agente: 'Painel do agente'
};

function mensagemDoErro(erro) {
  return erro instanceof ErroApi ? erro.message : 'Não foi possível acessar o servidor. Tente novamente.';
}

export default function App() {
  const csrf = useRef('');
  const titulo = useRef(null);
  const [tela, setTela] = useState('carregando');
  const [cliente, setCliente] = useState(null);
  const [conta, setConta] = useState(null);
  const [revisaoPerfil, setRevisaoPerfil] = useState(0);
  const [emailInicial, setEmailInicial] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState('');
  const [mensagem, setMensagem] = useState('');

  useEffect(() => {
    const controle = new AbortController();
    const { signal } = controle;

    async function iniciar() {
      try {
        const sessao = await requisitar('/sessao', { signal });
        csrf.current = sessao.csrf;
        if (sessao.perfil === 'AGENTE') {
          setConta(sessao);
          setTela('agente');
        } else if (sessao.autenticado) {
          setConta(sessao);
          const perfil = await requisitar('/clientes/me', { signal });
          setCliente(perfil);
          setTela('perfil');
        } else {
          setTela('login');
        }
      } catch (falha) {
        if (signal.aborted) return;
        if (falha.status === 401) {
          setTela('login');
        } else {
          setErro(mensagemDoErro(falha));
          setTela('falha');
        }
      }
    }

    iniciar();
    return () => controle.abort();
  }, []);

  useEffect(() => {
    if (tela !== 'carregando') titulo.current?.focus();
  }, [tela]);

  function navegar(destino) {
    setErro('');
    setMensagem('');
    setTela(destino);
  }

  async function operar(executar) {
    if (ocupado) return;
    setOcupado(true);
    setErro('');
    setMensagem('');
    try {
      await executar();
    } catch (falha) {
      setErro(mensagemDoErro(falha));
    } finally {
      setOcupado(false);
    }
  }

  function escrever(caminho, metodo, dados) {
    return requisitar(caminho, { metodo, dados, csrf: csrf.current });
  }

  function entrar(dados) {
    operar(async () => {
      const sessao = await escrever('/sessao', 'POST', dados);
      csrf.current = sessao.csrf;
      setConta(sessao);
      if (sessao.perfil === 'AGENTE') {
        setTela('agente');
      } else {
        setCliente(await requisitar('/clientes/me'));
        setTela('perfil');
      }
    });
  }

  function cadastrar(dados) {
    operar(async () => {
      const cadastrado = await escrever('/clientes', 'POST', dados);
      setEmailInicial(cadastrado.email);
      setTela('login');
      setMensagem('Cadastro criado. Entre para consultar seu perfil.');
    });
  }

  function atualizar(dados) {
    operar(async () => {
      const atualizado = await escrever('/clientes/me', 'PUT', dados);
      setCliente(atualizado);
      setRevisaoPerfil(anterior => anterior + 1);
      setMensagem('Cadastro atualizado.');
    });
  }

  function encerrarConta(caminho, dados, confirmacao) {
    operar(async () => {
      await escrever(caminho, 'DELETE', dados);
      setCliente(null);
      setConta(null);
      setEmailInicial('');
      setTela('carregando');
      try {
        const novaSessao = await requisitar('/sessao');
        csrf.current = novaSessao.csrf;
        setTela('login');
        setMensagem(confirmacao);
      } catch (falha) {
        setTela('falha');
        throw falha;
      }
    });
  }

  return (
    <>
      <header><div className="largura">Aluguel de automóveis</div></header>
      <main className="largura" aria-busy={ocupado || tela === 'carregando'}>
        <h1 ref={titulo} tabIndex={-1}>{titulos[tela]}</h1>
        <p role="status">{tela === 'carregando' ? 'Carregando…' : mensagem}</p>
        {erro && <p id="erro" role="alert">{erro}</p>}
        {tela === 'falha' && (
          <button type="button" onClick={() => window.location.reload()}>Tentar novamente</button>
        )}
        {tela === 'login' && (
          <FormularioLogin emailInicial={emailInicial} ocupado={ocupado} aoEntrar={entrar} aoCadastrar={() => navegar('cadastro')} />
        )}
        {tela === 'cadastro' && (
          <FormularioCliente ocupado={ocupado} aoSalvar={cadastrar} aoVoltar={() => navegar('login')} />
        )}
        {tela === 'perfil' && cliente && (
          <>
            <details>
              <summary>Meus dados</summary>
              <FormularioCliente key={revisaoPerfil} cliente={cliente} ocupado={ocupado} aoSalvar={atualizar} />
            </details>
            <AcoesConta
              ocupado={ocupado}
              aoSair={() => encerrarConta('/sessao', undefined, 'Você saiu da sua conta.')}
              aoExcluir={senha => encerrarConta('/clientes/me', { senha }, 'Conta desativada.')}
            />
            <Operacoes conta={conta} escrever={escrever} />
          </>
        )}
        {tela === 'agente' && conta && (
          <>
            <p>{conta.nome} · {conta.tipo === 'BANCO' ? 'Banco' : 'Empresa'}</p>
            <button type="button" className="secundario" disabled={ocupado}
              onClick={() => encerrarConta('/sessao', undefined, 'Você saiu da sua conta.')}>Sair</button>
            <Operacoes conta={conta} escrever={escrever} />
          </>
        )}
      </main>
    </>
  );
}
