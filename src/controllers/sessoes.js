import { conferirSenha } from '../services/senhas.js';
import { encerrarSessao, tokenCsrf, trocarSessao } from '../middleware/sessao.js';
import { identidade, modelosPerfil } from '../middleware/perfil.js';
import { ativo } from '../services/persistencia.js';
import { texto, senhaValida } from './dadosCadastro.js';

export async function consultarSessao(req, res) {
  const usuario = identidade(req);
  const conta = usuario
    ? await modelosPerfil[usuario.perfil].findOne({ _id: usuario.id, ativo }).select('nome tipo')
    : null;
  if (usuario && !conta) await trocarSessao(req);
  res.json({
    autenticado: Boolean(conta),
    perfil: conta ? usuario.perfil : null,
    nome: conta?.nome,
    tipo: conta?.tipo,
    csrf: tokenCsrf(req)
  });
}

export async function entrar(req, res) {
  const { perfil = 'CLIENTE', senha } = req.body ?? {};
  const email = texto(req.body?.email).toLowerCase();
  const Modelo = ['CLIENTE', 'AGENTE'].includes(perfil) ? modelosPerfil[perfil] : null;
  const conta = Modelo && email && email.length <= 254 && senhaValida(senha)
    ? await Modelo.findOne({ email, ativo }).select('+senhaHash')
    : null;

  if (!conta || !(await conferirSenha(senha, conta.senhaHash))) {
    return res.status(401).json({ erro: 'Perfil, e-mail ou senha inválidos.' });
  }

  await trocarSessao(req);
  if (perfil === 'AGENTE') req.session.agenteId = conta.id;
  else req.session.clienteId = conta.id;
  res.json({ autenticado: true, perfil, nome: conta.nome, tipo: conta.tipo, csrf: tokenCsrf(req) });
}

export async function sair(req, res) {
  await encerrarSessao(req, res);
  res.sendStatus(204);
}
