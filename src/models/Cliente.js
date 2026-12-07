import mongoose from 'mongoose';

const { Schema } = mongoose;

const vinculoSchema = new Schema({
  empregador: { type: String, required: true, trim: true, maxlength: 120 },
  rendimentoCentavos: {
    type: Number,
    required: true,
    min: 0,
    validate: Number.isSafeInteger
  }
}, { _id: false });

const clienteSchema = new Schema({
  nome: { type: String, required: true, trim: true, maxlength: 120 },
  cpf: { type: String, required: true, unique: true, match: /^\d{11}$/ },
  rg: { type: String, required: true, trim: true, maxlength: 30 },
  endereco: { type: String, required: true, trim: true, maxlength: 240 },
  profissao: { type: String, required: true, trim: true, maxlength: 120 },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
    maxlength: 254,
    match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  },
  senhaHash: { type: String, required: true, select: false },
  perfil: { type: String, enum: ['CLIENTE'], default: 'CLIENTE' },
  ativo: { type: Boolean, default: true },
  vinculos: {
    type: [vinculoSchema],
    validate: {
      validator: vinculos => vinculos.length <= 3,
      message: 'Cada cliente pode ter até três vínculos.'
    }
  }
}, { timestamps: true, optimisticConcurrency: true });

export const Cliente = mongoose.model('Cliente', clienteSchema);
