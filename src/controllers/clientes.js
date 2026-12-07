import { Cliente } from '../models/Cliente.js';
import { conferirSenha, criarSenhaHash } from '../services/senhas.js';
import { encerrarSessao } from '../middleware/sessao.js';
import { desativarTitular } from '../services/persistencia.js';
import { interpretarDados, senhaValida } from './dadosCadastro.js';

function apresentar(cliente) {
  return {
    nome: cliente.nome,
    cpf: cliente.cpf,
    rg: cliente.rg,
    endereco: cliente.endereco,
    profissao: cliente.profissao,
    email: cliente.email,
    vinculos: cliente.vinculos.map(({ empregador, rendimentoCentavos }) => ({
      empregador, rendimentoCentavos
    }))
  };
}

export async function cadastrar(req, res) {
  const { dados, erros } = interpretarDados(req.body);
  const senha = req.body?.senha;
  if (!senhaValida(senha)) erros.push('Use uma senha de 8 a 128 caracteres.');
  if (erros.length) return res.status(422).json({ erro: erros.join(' ') });

  const senhaHash = await criarSenhaHash(senha);
  const cliente = await Cliente.create({ ...dados, senhaHash });
  res.status(201).json(apresentar(cliente));
}

export function consultar(req, res) {
  res.json(apresentar(req.cliente));
}

export async function atualizar(req, res) {
  const { dados, erros } = interpretarDados(req.body);
  if (erros.length) return res.status(422).json({ erro: erros.join(' ') });

  req.cliente.set(dados);
  await req.cliente.save();
  res.json(apresentar(req.cliente));
}

export async function excluir(req, res) {
  const senha = req.body?.senha;
  if (!senhaValida(senha) || !(await conferirSenha(senha, req.cliente.senhaHash))) {
    return res.status(422).json({ erro: 'Confira a senha para confirmar a exclusão.' });
  }

  await desativarTitular(Cliente, req.cliente.id, 'CLIENTE', req.cliente.__v);
  await encerrarSessao(req, res);
  res.sendStatus(204);
}
