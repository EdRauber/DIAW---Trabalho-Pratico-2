import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { consultarSessao, entrar, sair } from '../controllers/sessoes.js';

export const sessoes = Router();
const limitarLogin = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  skipSuccessfulRequests: true,
  message: { erro: 'Muitas tentativas de entrar. Aguarde alguns minutos.' }
});

sessoes.get('/', consultarSessao);
sessoes.post('/', limitarLogin, entrar);
sessoes.delete('/', sair);
