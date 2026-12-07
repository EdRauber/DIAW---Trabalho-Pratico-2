import mongoose from 'mongoose';

const { Schema } = mongoose;
const automovelSchema = new Schema({
  marca: { type: String, required: true, trim: true, maxlength: 60 },
  modelo: { type: String, required: true, trim: true, maxlength: 80 },
  ano: { type: Number, required: true, min: 1886, validate: Number.isInteger },
  placa: { type: String, required: true, unique: true, match: /^[A-Z]{3}\d[A-Z\d]\d{2}$/ },
  matricula: { type: String, required: true, unique: true, maxlength: 50 },
  donoTipo: { type: String, enum: ['CLIENTE', 'AGENTE'], required: true },
  donoId: { type: Schema.Types.ObjectId, required: true },
  ativo: { type: Boolean, default: true }
}, { timestamps: true, optimisticConcurrency: true, collection: 'automoveis' });

automovelSchema.index({ donoTipo: 1, donoId: 1, ativo: 1 });

export const Automovel = mongoose.model('Automovel', automovelSchema);
