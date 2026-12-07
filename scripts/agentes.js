import mongoose from 'mongoose';
import { Agente } from '../src/models/Agente.js';
import { desativarTitular, iniciarModelos } from '../src/services/persistencia.js';
import { criarSenhaHash } from '../src/services/senhas.js';
import { senhaValida, texto } from '../src/controllers/dadosCadastro.js';

async function executar(acao, emailArgumento, novoEmail) {
  if (acao === 'listar') {
    console.table(await Agente.find().select('-_id nome email cnpj tipo ativo').sort({ nome: 1 }).lean());
    return;
  }

  const email = texto(emailArgumento ?? process.env.AGENTE_EMAIL).toLowerCase();
  const senha = process.env.AGENTE_SENHA;

  if (acao === 'criar') {
    if (!senhaValida(senha)) throw new Error('Defina AGENTE_SENHA com 8 a 128 caracteres.');
    await Agente.create({
      email,
      nome: process.env.AGENTE_NOME,
      cnpj: texto(process.env.AGENTE_CNPJ).replace(/[.\/-]/g, ''),
      endereco: process.env.AGENTE_ENDERECO,
      tipo: texto(process.env.AGENTE_TIPO).toUpperCase(),
      senhaHash: await criarSenhaHash(senha)
    });
    console.log('Agente cadastrado.');
    return;
  }

  const agente = await Agente.findOne({ email }).select('+senhaHash');
  if (!agente) throw new Error('Agente não encontrado.');
  if (acao === 'consultar') {
    console.table([{ nome: agente.nome, email: agente.email, cnpj: agente.cnpj, endereco: agente.endereco, tipo: agente.tipo, ativo: agente.ativo }]);
    return;
  }

  if (acao === 'editar') {
    if (!agente.ativo) throw new Error('O agente está desativado.');
    if (novoEmail) agente.email = texto(novoEmail).toLowerCase();
    if (process.env.AGENTE_NOME !== undefined) agente.nome = process.env.AGENTE_NOME;
    if (process.env.AGENTE_CNPJ !== undefined) agente.cnpj = texto(process.env.AGENTE_CNPJ).replace(/[.\/-]/g, '');
    if (process.env.AGENTE_ENDERECO !== undefined) agente.endereco = process.env.AGENTE_ENDERECO;
    if (senha !== undefined) {
      if (!senhaValida(senha)) throw new Error('Use uma senha de 8 a 128 caracteres.');
      agente.senhaHash = await criarSenhaHash(senha);
    }
    await agente.save();
    console.log('Agente atualizado.');
    return;
  }

  await desativarTitular(Agente, agente.id, 'AGENTE', agente.__v);
  console.log('Agente desativado.');
}

const [acao, email, novoEmail] = process.argv.slice(2);
try {
  if (!['criar', 'listar', 'consultar', 'editar', 'excluir'].includes(acao)) {
    throw new Error('Use criar, listar, consultar <email>, editar <email> [novoEmail] ou excluir <email>.');
  }
  if (!process.env.MONGODB_URI) throw new Error('Defina MONGODB_URI.');
  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 8000 });
  await iniciarModelos();
  await executar(acao, email, novoEmail);
} catch (erro) {
  if (erro.name === 'ValidationError') {
    console.error('Confira os campos:', Object.keys(erro.errors).join(', '));
  } else if (erro.code === 11000) {
    console.error('Já existe um agente com esse CNPJ ou e-mail.');
  } else {
    console.error(erro.mensagemPublica ?? (erro.name === 'Error' && !erro.code ? erro.message : erro.name));
  }
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
