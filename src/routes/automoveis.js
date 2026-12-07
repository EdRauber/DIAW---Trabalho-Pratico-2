import { Router } from 'express';
import { exigirPerfil } from '../middleware/perfil.js';
import * as controlador from '../controllers/automoveis.js';

export const automoveis = Router();
const agente = exigirPerfil('AGENTE');
const logado = exigirPerfil('CLIENTE', 'AGENTE');

automoveis.get('/', logado, controlador.listarAutomoveis);
automoveis.get('/proprietarios', agente, controlador.listarProprietarios);
automoveis.get('/:id', logado, controlador.consultarAutomovel);
automoveis.post('/', agente, controlador.cadastrarAutomovel);
automoveis.put('/:id', agente, controlador.atualizarAutomovel);
automoveis.delete('/:id', agente, controlador.excluirAutomovel);
