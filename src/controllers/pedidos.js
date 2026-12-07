import { Cliente } from '../models/Cliente.js';
import { Agente } from '../models/Agente.js';
import { Automovel } from '../models/Automovel.js';
import { PedidoAluguel } from '../models/PedidoAluguel.js';
import { transacao, vincularAtivo } from '../services/persistencia.js';
import { STATUS, dadosCredito, erroHttp, pareceres, periodo, verificarId } from '../services/regras.js';
import { texto } from './dadosCadastro.js';

function filtroDeEdicao(req) {
  return { _id: verificarId(req.params.id), cliente: req.usuario.id };
}

function filtroVisivel(usuario) {
  if (usuario.perfil === 'CLIENTE') return { cliente: usuario.id };
  const or = [{ status: STATUS.EM_ANALISE }, { 'avaliacao.agente': usuario.id }];
  if (usuario.tipo === 'BANCO') {
    or.push({ status: STATUS.EM_EXECUCAO, credito: { $exists: false } }, { 'credito.banco': usuario.id });
  }
  return { $or: or };
}

function detalhes(consulta) {
  return consulta.select('-__v').populate([
    { path: 'automovel', select: 'marca modelo placa ano' },
    { path: 'cliente', select: 'nome vinculos' },
    { path: 'avaliacao.agente', select: 'nome tipo' },
    { path: 'credito.banco', select: 'nome tipo' }
  ]).lean();
}

function apresentar(pedido, usuario) {
  if (usuario.perfil === 'CLIENTE') {
    if (pedido.cliente) pedido.cliente = { nome: pedido.cliente.nome };
    return pedido;
  }

  const responsavel = String(pedido.avaliacao?.agente?._id) === usuario.id;
  if (pedido.cliente && pedido.status !== STATUS.EM_ANALISE && !responsavel) {
    pedido.cliente = { nome: pedido.cliente.nome };
  }
  if (pedido.credito && String(pedido.credito.banco?._id) !== usuario.id) delete pedido.credito;
  return pedido;
}

export async function listarPedidos(req, res) {
  const pedidos = await detalhes(PedidoAluguel.find(filtroVisivel(req.usuario)).sort({ createdAt: -1 }));
  res.json(pedidos.map(pedido => apresentar(pedido, req.usuario)));
}

export async function consultarPedido(req, res) {
  const pedido = await detalhes(PedidoAluguel.findOne({
    _id: verificarId(req.params.id), ...filtroVisivel(req.usuario)
  }));
  if (!pedido) throw erroHttp(404, 'Pedido não encontrado.');
  res.json(apresentar(pedido, req.usuario));
}

function dadosPedido(corpo) {
  return {
    automovel: verificarId(corpo?.automovel),
    ...periodo(corpo?.inicio, corpo?.fim)
  };
}

export async function criarPedido(req, res) {
  const dados = dadosPedido(req.body);
  const cliente = req.usuario.id;
  const pedido = await transacao(async sessao => {
    await vincularAtivo(Cliente, cliente, sessao, 'A conta está desativada.');
    await vincularAtivo(Automovel, dados.automovel, sessao, 'O automóvel está indisponível.');
    const [criado] = await PedidoAluguel.create([{ ...dados, cliente }], { session: sessao });
    return criado;
  });
  res.status(201).json({ id: pedido.id, status: pedido.status });
}

async function atualizarComCondicao(filtro, campos, sessao) {
  const pedido = await PedidoAluguel.findOneAndUpdate(filtro, { $set: campos, $inc: { __v: 1 } }, {
    returnDocument: 'after', runValidators: true, session: sessao
  });
  if (!pedido) throw erroHttp(409, 'O pedido não está disponível para esta operação.');
  return pedido;
}

export async function editarPedido(req, res) {
  const filtro = { ...filtroDeEdicao(req), status: STATUS.EM_ANALISE };
  const dados = dadosPedido(req.body);
  await transacao(async sessao => {
    await vincularAtivo(Cliente, req.usuario.id, sessao, 'A conta está desativada.');
    await vincularAtivo(Automovel, dados.automovel, sessao, 'O automóvel está indisponível.');
    await atualizarComCondicao(filtro, dados, sessao);
  });
  res.sendStatus(204);
}

export async function cancelarPedido(req, res) {
  await atualizarComCondicao({
    ...filtroDeEdicao(req), status: { $in: [STATUS.EM_ANALISE, STATUS.APROVADO] }
  }, { status: STATUS.CANCELADO });
  res.sendStatus(204);
}

export async function avaliarPedido(req, res) {
  const _id = verificarId(req.params.id);
  const { parecer } = req.body ?? {};
  const justificativa = texto(req.body?.justificativa);
  if (!pareceres.includes(parecer) || !justificativa || justificativa.length > 1000) {
    throw erroHttp(422, 'Informe aprovação ou reprovação e justifique a decisão.');
  }
  const agente = req.usuario.id;
  await transacao(async sessao => {
    await vincularAtivo(Agente, agente, sessao, 'A conta está desativada.');
    await atualizarComCondicao({ _id, status: STATUS.EM_ANALISE }, {
      status: parecer, avaliacao: { agente, data: new Date(), parecer, justificativa }
    }, sessao);
  });
  res.sendStatus(204);
}

export async function confirmarPedido(req, res) {
  const filtro = { ...filtroDeEdicao(req), status: STATUS.APROVADO };
  await transacao(async sessao => {
    const pedido = await PedidoAluguel.findOne(filtro).session(sessao);
    if (!pedido) throw erroHttp(409, 'Apenas pedidos aprovados podem entrar em execução.');
    if (pedido.fim <= hoje()) throw erroHttp(409, 'O período do pedido já passou.');
    await vincularAtivo(Automovel, pedido.automovel, sessao, 'O automóvel está indisponível.');

    const ocupado = await PedidoAluguel.exists({
      automovel: pedido.automovel, status: STATUS.EM_EXECUCAO,
      inicio: { $lt: pedido.fim }, fim: { $gt: pedido.inicio }
    }).session(sessao);
    if (ocupado) throw erroHttp(409, 'Já existe um aluguel em execução nesse período.');

    await atualizarComCondicao(filtro, { status: STATUS.EM_EXECUCAO }, sessao);
  });
  res.sendStatus(204);
}

function hoje() {
  return new Date().toISOString().slice(0, 10);
}

export async function concluirPedido(req, res) {
  await atualizarComCondicao({
    ...filtroDeEdicao(req), status: STATUS.EM_EXECUCAO, fim: { $lte: hoje() }
  }, { status: STATUS.CONCLUIDO });
  res.sendStatus(204);
}

function banco(req) {
  if (req.usuario.tipo !== 'BANCO') throw erroHttp(403, 'Somente agentes bancários operam contratos de crédito.');
  return req.usuario.id;
}

export async function criarCredito(req, res) {
  const bancoId = banco(req);
  const _id = verificarId(req.params.id);
  const dados = dadosCredito(req.body);

  await transacao(async sessao => {
    await vincularAtivo(Agente, bancoId, sessao, 'A conta está desativada.');
    await atualizarComCondicao({ _id, status: STATUS.EM_EXECUCAO, credito: { $exists: false } }, {
      credito: { ...dados, banco: bancoId, situacao: 'ATIVO', criadoEm: new Date() }
    }, sessao);
  });
  res.status(201).json({ situacao: 'ATIVO' });
}

export async function consultarCredito(req, res) {
  const pedido = await PedidoAluguel.findOne({
    _id: verificarId(req.params.id), 'credito.banco': banco(req)
  }).select('credito').lean();
  if (!pedido) throw erroHttp(404, 'Contrato não encontrado.');
  res.json(pedido.credito);
}

export async function editarCredito(req, res) {
  const filtro = { _id: verificarId(req.params.id), 'credito.banco': banco(req), 'credito.situacao': 'ATIVO' };
  const dados = dadosCredito(req.body);
  const situacao = req.body?.situacao ?? 'ATIVO';
  if (!['ATIVO', 'QUITADO'].includes(situacao)) throw erroHttp(422, 'Situação de crédito inválida.');

  await atualizarComCondicao(filtro, {
    'credito.valorCentavos': dados.valorCentavos,
    'credito.prazoMeses': dados.prazoMeses,
    'credito.situacao': situacao
  });
  res.sendStatus(204);
}

export async function excluirCredito(req, res) {
  await atualizarComCondicao({
    _id: verificarId(req.params.id), 'credito.banco': banco(req), 'credito.situacao': 'ATIVO'
  }, { 'credito.situacao': 'CANCELADO' });
  res.sendStatus(204);
}
