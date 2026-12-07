import mongoose from 'mongoose';
import { Agente } from '../models/Agente.js';
import { Automovel } from '../models/Automovel.js';
import { Cliente } from '../models/Cliente.js';
import { PedidoAluguel } from '../models/PedidoAluguel.js';
import { compromissos, erroHttp } from './regras.js';

export const ativo = { $ne: false };
export const transacao = executar => mongoose.connection.transaction(executar);

// A escrita no documento referenciado concorre com a desativação dele.
export async function vincularAtivo(Modelo, id, sessao, mensagem) {
  const registro = await Modelo.findOneAndUpdate(
    { _id: id, ativo }, { $inc: { __v: 1 } }, { session: sessao, timestamps: false }
  );
  if (!registro) throw erroHttp(409, mensagem);
  return registro;
}

export async function desativarTitular(Modelo, id, tipo, versao) {
  return transacao(async sessao => {
    const filtro = { _id: id, ativo };
    if (versao !== undefined) filtro.__v = versao;
    const registro = await Modelo.findOneAndUpdate(
      filtro, { $set: { ativo: false }, $inc: { __v: 1 } }, { session: sessao }
    );
    if (!registro) throw erroHttp(409, 'Conta indisponível ou alterada. Recarregue e tente novamente.');

    if (await Automovel.exists({ donoId: id, donoTipo: tipo, ativo: true }).session(sessao)) {
      throw erroHttp(409, 'Transfira ou desative os veículos ativos deste proprietário antes de excluir a conta.');
    }
    if (tipo === 'CLIENTE' &&
        await PedidoAluguel.exists({ cliente: id, status: { $in: compromissos } }).session(sessao)) {
      throw erroHttp(409, 'A conta tem pedidos em análise, aprovados ou em execução.');
    }
    if (Modelo === Agente &&
        await PedidoAluguel.exists({ 'credito.banco': id, 'credito.situacao': 'ATIVO' }).session(sessao)) {
      throw erroHttp(409, 'A conta tem contratos de crédito ativos.');
    }
  });
}

export async function iniciarModelos() {
  await Promise.all([Cliente.init(), Agente.init(), Automovel.init(), PedidoAluguel.init()]);
}
