import { fileURLToPath } from 'node:url';
import express from 'express';
import session from 'express-session';
import { protegerEscrita } from './middleware/sessao.js';
import { clientes } from './routes/clientes.js';
import { sessoes } from './routes/sessoes.js';
import { automoveis } from './routes/automoveis.js';
import { pedidos } from './routes/pedidos.js';

export function criarApp({ segredo, store, producao = false, confiarProxy = false }) {
  const app = express();
  app.disable('x-powered-by');
  if (confiarProxy) app.set('trust proxy', 1);

  app.use((req, res, next) => {
    res.set({
      'Content-Security-Policy': "default-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
      'X-Content-Type-Options': 'nosniff'
    });
    next();
  });

  const api = express.Router();
  api.use((req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  });
  api.use(express.json({ limit: '16kb' }));
  api.use(session({
    name: 'aluguel.sid',
    secret: segredo,
    store,
    resave: false,
    saveUninitialized: false,
    cookie: { httpOnly: true, sameSite: 'lax', secure: producao, maxAge: 60 * 60 * 1000 }
  }));
  api.use(protegerEscrita);
  api.use('/sessao', sessoes);
  api.use('/clientes', clientes);
  api.use('/automoveis', automoveis);
  api.use('/pedidos', pedidos);
  api.use((req, res) => res.status(404).json({ erro: 'Rota não encontrada.' }));
  app.use('/api', api);

  app.use(express.static(fileURLToPath(new URL('../dist/', import.meta.url))));
  app.use((req, res) => res.status(404).send('Página não encontrada.'));
  app.use((erro, req, res, next) => {
    if (res.headersSent) return next(erro);
    if (erro.mensagemPublica) return res.status(erro.status).json({ erro: erro.mensagemPublica });
    if (erro.type === 'entity.parse.failed' || erro.type === 'entity.too.large') {
      return res.status(erro.status).json({ erro: 'O corpo JSON da requisição é inválido ou muito grande.' });
    }
    if (erro.name === 'ValidationError') {
      const campos = Object.keys(erro.errors).join(', ');
      return res.status(422).json({ erro: `Confira os campos do cadastro: ${campos}.` });
    }
    if (erro.code === 11000) {
      return res.status(409).json({ erro: 'Já existe um registro com CPF, e-mail, placa ou matrícula informados.' });
    }
    if (erro.name === 'VersionError' || erro.name === 'DocumentNotFoundError') {
      return res.status(409).json({ erro: 'O perfil mudou durante a operação. Recarregue a página.' });
    }
    console.error('Falha na requisição:', erro.name);
    res.status(500).json({ erro: 'Ocorreu um erro ao processar a solicitação.' });
  });
  return app;
}
