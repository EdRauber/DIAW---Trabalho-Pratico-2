import { Cliente } from '../models/Cliente.js';
import { conferirSenha } from '../services/senhas.js';
import { encerrarSessao, tokenCsrf, trocarSessao } from '../middleware/sessao.js';
import { texto, senhaValida } from './dadosCadastro.js';

export function consultarSessao(req, res) {
  res.json({ autenticado: Boolean(req.session.clienteId), csrf: tokenCsrf(req) });
}

export async function entrar(req, res) {
  const email = texto(req.body?.email).toLowerCase();
  const senha = req.body?.senha;
  const cliente = email && email.length <= 254 && senhaValida(senha)
    ? await Cliente.findOne({ email, ativo: { $ne: false } }).select('+senhaHash')
    : null;

  if (!cliente || !(await conferirSenha(senha, cliente.senhaHash))) {
    return res.status(401).json({ erro: 'E-mail ou senha inválidos.' });
  }

  await trocarSessao(req);
  req.session.clienteId = cliente.id;
  res.json({ autenticado: true, csrf: tokenCsrf(req) });
}

export async function sair(req, res) {
  await encerrarSessao(req, res);
  res.sendStatus(204);
}
