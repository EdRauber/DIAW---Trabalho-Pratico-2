import { Router } from 'express';
import { exigirPerfil } from '../middleware/perfil.js';
import * as controlador from '../controllers/pedidos.js';

export const pedidos = Router();
const cliente = exigirPerfil('CLIENTE');
const agente = exigirPerfil('AGENTE');
const logado = exigirPerfil('CLIENTE', 'AGENTE');

pedidos.get('/', logado, controlador.listarPedidos);
pedidos.post('/', cliente, controlador.criarPedido);
pedidos.get('/:id', logado, controlador.consultarPedido);
pedidos.put('/:id', cliente, controlador.editarPedido);
pedidos.patch('/:id/cancelamento', cliente, controlador.cancelarPedido);
pedidos.patch('/:id/confirmacao', cliente, controlador.confirmarPedido);
pedidos.patch('/:id/conclusao', cliente, controlador.concluirPedido);
pedidos.post('/:id/avaliacao', agente, controlador.avaliarPedido);
pedidos.post('/:id/credito', agente, controlador.criarCredito);
pedidos.get('/:id/credito', agente, controlador.consultarCredito);
pedidos.put('/:id/credito', agente, controlador.editarCredito);
pedidos.delete('/:id/credito', agente, controlador.excluirCredito);
