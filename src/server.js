import { once } from 'node:events';
import * as connectMongo from 'connect-mongo';
import mongoose from 'mongoose';
import { criarApp } from './app.js';
import { iniciarModelos } from './services/persistencia.js';

const MongoStore = connectMongo.MongoStore ?? connectMongo.default;
const { MONGODB_URI, SESSION_SECRET, PORT = 3000 } = process.env;
const render = process.env.RENDER === 'true';
const producao = render || process.env.NODE_ENV === 'production';
const host = producao ? '0.0.0.0' : '127.0.0.1';

try {
  if (!MONGODB_URI || !SESSION_SECRET || SESSION_SECRET.length < 32) {
    throw new Error('CONFIGURACAO');
  }

  await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 8000 });
  await iniciarModelos();

  const store = MongoStore.create({
    client: mongoose.connection.getClient(),
    dbName: mongoose.connection.name,
    collectionName: 'sessoes'
  });
  store.on('error', erro => console.error('Falha no armazenamento de sessões:', erro.name));

  const app = criarApp({ segredo: SESSION_SECRET, store, producao, confiarProxy: render });
  const servidor = app.listen(Number(PORT), host);
  await once(servidor, 'listening');
  console.log(`Servidor escutando em ${host}:${PORT}.`);
} catch (erro) {
  if (erro.message === 'CONFIGURACAO') {
    console.error('Defina MONGODB_URI e SESSION_SECRET (mínimo de 32 caracteres).');
  } else {
    console.error('Falha ao iniciar a aplicação:', erro.code ?? erro.name);
  }
  await mongoose.disconnect();
  process.exitCode = 1;
}
