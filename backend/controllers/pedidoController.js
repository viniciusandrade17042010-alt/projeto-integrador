import {
  buscarPedidoCliente,
  listarPedidosCliente,
  pagarPedidoSimulado
} from '../models/pedidoModel.js';

export const PedidoController = {
  async listar(req, res, next) {
    try {
      const pedidos = await listarPedidosCliente(req.usuario.id_cliente);
      return res.json(pedidos);
    } catch (error) {
      error.customMessage = 'Erro ao buscar pedidos';
      next(error);
    }
  },

  async buscarPorId(req, res, next) {
    try {
      const id_pedido = Number(req.params.id_pedido);
      const pedido = await buscarPedidoCliente(req.usuario.id_cliente, id_pedido);
      if (!pedido) {
        return res.status(404).json({ message: 'Pedido não encontrado.' });
      }
      return res.json(pedido);
    } catch (error) {
      error.customMessage = 'Erro ao buscar pedido';
      next(error);
    }
  },

  async pagar(req, res, next) {
    try {
      const { forma_pagamento } = req.body || {};
      if (!['PIX_SIMULADO', 'CARTAO_SIMULADO'].includes(forma_pagamento)) {
        return res.status(400).json({ message: 'Escolha Pix ou cartão de demonstração.' });
      }

      const pedido = await pagarPedidoSimulado(
        req.usuario.id_cliente,
        Number(req.params.id_pedido),
        forma_pagamento
      );
      if (!pedido) {
        return res.status(404).json({ message: 'Pedido não encontrado.' });
      }

      return res.json({
        ...pedido,
        message: 'Pagamento aprovado somente na simulação. Nenhuma cobrança real foi feita.'
      });
    } catch (error) {
      if (!error.statusCode || error.statusCode >= 500) {
        error.customMessage = 'Erro ao pagar pedido na simulação';
      }
      next(error);
    }
  }
};
