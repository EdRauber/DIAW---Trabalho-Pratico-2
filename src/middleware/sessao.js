import { randomBytes } from 'node:crypto';
import { Cliente } from '../models/Cliente.js';

export function tokenCsrf(req) {
  req.session.csrf ??= randomBytes(32).toString('hex');
  return req.session.csrf;
}

export function protegerEscrita(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  if (req.session.csrf && req.get('X-CSRF-Token') === req.session.csrf) return next();
  res.status(403).json({ erro: 'Sessão expirada ou formulário inválido. Recarregue a página.' });
}

export function verificarSessao(req, res, next) {
  if (req.session.agenteId) return res.status(403).json({ erro: 'Esta função é exclusiva do cliente.' });
  if (!req.session.clienteId) return res.status(401).json({ erro: 'Entre para acessar seu perfil.' });
  next();
}

export async function carregarCliente(req, res, next) {
  const consulta = Cliente.findOne({ _id: req.session.clienteId, ativo: { $ne: false } });
  if (req.method === 'DELETE') consulta.select('+senhaHash');

  req.cliente = await consulta;
  if (!req.cliente) return res.status(401).json({ erro: 'Conta indisponível. Entre com uma conta ativa.' });
  next();
}

export function trocarSessao(req) {
  return new Promise((resolve, reject) => {
    req.session.regenerate(erro => erro ? reject(erro) : resolve());
  });
}

export function encerrarSessao(req, res) {
  res.clearCookie('aluguel.sid');
  return new Promise((resolve, reject) => {
    req.session.destroy(erro => erro ? reject(erro) : resolve());
  });
}
