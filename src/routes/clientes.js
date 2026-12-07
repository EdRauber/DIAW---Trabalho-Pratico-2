import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { cadastrar, consultar, atualizar, excluir } from '../controllers/clientes.js';
import { carregarCliente, verificarSessao } from '../middleware/sessao.js';

export const clientes = Router();
const limitarCadastro = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  message: { erro: 'Muitos cadastros tentados. Aguarde alguns minutos.' }
});

clientes.post('/', limitarCadastro, cadastrar);
clientes.use('/me', verificarSessao, carregarCliente);
clientes.get('/me', consultar);
clientes.put('/me', atualizar);
clientes.delete('/me', excluir);
