import { Agente } from '../models/Agente.js';
import { Automovel } from '../models/Automovel.js';
import { Cliente } from '../models/Cliente.js';
import { PedidoAluguel } from '../models/PedidoAluguel.js';
import { ativo, transacao, vincularAtivo } from '../services/persistencia.js';
import { compromissos, erroHttp, verificarId } from '../services/regras.js';
import { texto } from './dadosCadastro.js';

function dadosAutomovel(corpo = {}) {
  const { ano, donoTipo } = corpo;
  if (!Number.isInteger(ano) || ano > new Date().getFullYear() + 1) {
    throw erroHttp(422, 'Informe um ano válido.');
  }
  if (!['CLIENTE', 'AGENTE'].includes(donoTipo)) throw erroHttp(422, 'Escolha um proprietário cadastrado.');
  return {
    marca: texto(corpo.marca), modelo: texto(corpo.modelo), ano,
    placa: texto(corpo.placa).replace(/[- ]/g, '').toUpperCase(),
    matricula: texto(corpo.matricula).toUpperCase(),
    donoTipo, donoId: verificarId(corpo.donoId)
  };
}

export async function listarAutomoveis(req, res) {
  const consulta = req.usuario.perfil === 'CLIENTE'
    ? Automovel.find({ ativo }).select('marca modelo ano placa')
    : Automovel.find().select('-__v');
  res.json(await consulta.sort({ marca: 1, modelo: 1 }));
}

export async function consultarAutomovel(req, res) {
  const carro = await Automovel.findById(verificarId(req.params.id)).select('-__v');
  if (!carro || (req.usuario.perfil === 'CLIENTE' && !carro.ativo)) {
    throw erroHttp(404, 'Automóvel não encontrado.');
  }
  if (req.usuario.perfil === 'CLIENTE') {
    return res.json({ _id: carro.id, marca: carro.marca, modelo: carro.modelo, ano: carro.ano, placa: carro.placa });
  }
  res.json(carro);
}

export async function listarProprietarios(req, res) {
  const [clientes, agentes] = await Promise.all([
    Cliente.find({ ativo }).select('nome').sort({ nome: 1 }).lean(),
    Agente.find({ ativo }).select('nome tipo').sort({ nome: 1 }).lean()
  ]);
  res.json([
    ...clientes.map(conta => ({ ...conta, donoTipo: 'CLIENTE' })),
    ...agentes.map(conta => ({ ...conta, donoTipo: 'AGENTE' }))
  ]);
}

async function salvar(req, id) {
  const dados = dadosAutomovel(req.body);
  return transacao(async sessao => {
    const Modelo = dados.donoTipo === 'CLIENTE' ? Cliente : Agente;
    await vincularAtivo(Modelo, dados.donoId, sessao, 'O proprietário precisa estar ativo.');
    if (!id) {
      const [carro] = await Automovel.create([dados], { session: sessao });
      return carro;
    }
    const carro = await Automovel.findOne({ _id: id, ativo: true }).session(sessao);
    if (!carro) throw erroHttp(404, 'Automóvel ativo não encontrado.');
    carro.set(dados);
    return carro.save({ session: sessao });
  });
}

export async function cadastrarAutomovel(req, res) {
  res.status(201).json(await salvar(req));
}

export async function atualizarAutomovel(req, res) {
  res.json(await salvar(req, verificarId(req.params.id)));
}

export async function excluirAutomovel(req, res) {
  const id = verificarId(req.params.id);
  await transacao(async sessao => {
    const carro = await Automovel.findOneAndUpdate(
      { _id: id, ativo: true }, { $set: { ativo: false }, $inc: { __v: 1 } }, { session: sessao }
    );
    if (!carro) throw erroHttp(404, 'Automóvel ativo não encontrado.');
    if (await PedidoAluguel.exists({ automovel: id, status: { $in: compromissos } }).session(sessao)) {
      throw erroHttp(409, 'O automóvel tem pedidos em análise, aprovados ou em execução.');
    }
  });
  res.sendStatus(204);
}
