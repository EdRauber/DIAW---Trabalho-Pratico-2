import mongoose from 'mongoose';
import { STATUS, pareceres } from '../services/regras.js';

const { Schema } = mongoose;
const avaliacao = new Schema({
  agente: { type: Schema.Types.ObjectId, ref: 'Agente', required: true },
  data: { type: Date, required: true },
  parecer: { type: String, enum: pareceres, required: true },
  justificativa: { type: String, required: true, trim: true, maxlength: 1000 }
}, { _id: false });

const credito = new Schema({
  banco: { type: Schema.Types.ObjectId, ref: 'Agente', required: true },
  valorCentavos: { type: Number, required: true, min: 1, validate: Number.isSafeInteger },
  prazoMeses: { type: Number, required: true, min: 1, max: 120, validate: Number.isInteger },
  situacao: { type: String, enum: ['ATIVO', 'QUITADO', 'CANCELADO'], default: 'ATIVO' },
  criadoEm: { type: Date, required: true }
}, { _id: false });

const pedidoSchema = new Schema({
  cliente: { type: Schema.Types.ObjectId, ref: 'Cliente', required: true },
  automovel: { type: Schema.Types.ObjectId, ref: 'Automovel', required: true },
  inicio: { type: String, required: true },
  fim: { type: String, required: true },
  status: { type: String, enum: Object.values(STATUS), default: STATUS.EM_ANALISE },
  avaliacao,
  credito
}, { timestamps: true, optimisticConcurrency: true, collection: 'pedidos' });

pedidoSchema.index({ cliente: 1, status: 1 });
pedidoSchema.index({ automovel: 1, status: 1 });
pedidoSchema.index({ status: 1, createdAt: 1 });
pedidoSchema.index({ 'credito.banco': 1, status: 1 });

export const PedidoAluguel = mongoose.model('PedidoAluguel', pedidoSchema);
