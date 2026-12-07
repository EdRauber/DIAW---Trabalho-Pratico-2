import mongoose from 'mongoose';

const { Schema } = mongoose;
const agenteSchema = new Schema({
  nome: { type: String, required: true, trim: true, maxlength: 120 },
  cnpj: { type: String, required: true, unique: true, match: /^\d{14}$/ },
  endereco: { type: String, required: true, trim: true, maxlength: 240 },
  tipo: { type: String, enum: ['EMPRESA', 'BANCO'], required: true },
  email: {
    type: String, required: true, unique: true, trim: true, lowercase: true,
    maxlength: 254, match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  },
  senhaHash: { type: String, required: true, select: false },
  ativo: { type: Boolean, default: true }
}, { timestamps: true, optimisticConcurrency: true, collection: 'agentes' });

export const Agente = mongoose.model('Agente', agenteSchema);
