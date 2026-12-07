import { Agente } from '../models/Agente.js';
import { Cliente } from '../models/Cliente.js';
import { ativo } from '../services/persistencia.js';
import { erroHttp } from '../services/regras.js';

export const modelosPerfil = { CLIENTE: Cliente, AGENTE: Agente };

export function identidade(req) {
  if (req.session.agenteId) return { perfil: 'AGENTE', id: req.session.agenteId };
  if (req.session.clienteId) return { perfil: 'CLIENTE', id: req.session.clienteId };
  return null;
}

export function exigirPerfil(...perfis) {
  return async (req, res, next) => {
    const usuario = identidade(req);
    if (!usuario) throw erroHttp(401, 'Entre para acessar esta função.');
    if (!perfis.includes(usuario.perfil)) throw erroHttp(403, 'Seu perfil não tem acesso a esta função.');
    const conta = await modelosPerfil[usuario.perfil].findOne({ _id: usuario.id, ativo }).select('nome tipo');
    if (!conta) throw erroHttp(401, 'Conta indisponível. Entre com uma conta ativa.');
    req.usuario = { ...usuario, nome: conta.nome, tipo: conta.tipo };
    next();
  };
}
