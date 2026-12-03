// Finaliza o carrinho em uma transacao e mantém o pagamento pendente até a simulação.
import conexao from '../config/db.js';

function criarErro(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function agruparPedidos(rows) {
  const pedidos = new Map();

  for (const row of rows) {
    let pedido = pedidos.get(row.id_pedido);
    if (!pedido) {
      pedido = {
        id_pedido: row.id_pedido,
        valor_total: row.valor_total,
        status_pagamento: row.status_pagamento,
        forma_pagamento: row.forma_pagamento,
        data_pedido: row.data_pedido,
        itens: []
      };
      pedidos.set(row.id_pedido, pedido);
    }

    if (row.id_item_pedido !== null) {
      pedido.itens.push({
        nome_produto: row.nome_produto,
        quantidade: row.quantidade,
        preco_unitario: row.preco_unitario,
        subtotal: row.subtotal
      });
    }
  }

  return [...pedidos.values()];
}

export async function finalizarPedido(id_cliente) {
  const conexaoTransacao = await conexao.getConnection();
  let transacaoIniciada = false;

  try {
    await conexaoTransacao.beginTransaction();
    transacaoIniciada = true;

    const [itens] = await conexaoTransacao.query(`
      SELECT c.id_carrinho, c.id_produto, c.quantidade,
             p.nome_produto, p.preco, p.estoque
      FROM carrinho_de_compra c
      INNER JOIN produto p ON p.id_produto = c.id_produto
      WHERE c.id_cliente = ? AND c.status_produto = 'PENDENTE'
      FOR UPDATE
    `, [id_cliente]);

    if (itens.length === 0) {
      throw criarErro(400, 'O carrinho está vazio.');
    }

    let totalCentavos = 0;
    for (const item of itens) {
      const quantidade = Number(item.quantidade);
      const estoque = Number(item.estoque);
      const precoCentavos = Math.round(Number(item.preco) * 100);

      if (!Number.isSafeInteger(quantidade) || quantidade <= 0 || quantidade > estoque) {
        throw criarErro(409, `Estoque insuficiente para '${item.nome_produto}'.`);
      }
      if (!Number.isSafeInteger(precoCentavos) || precoCentavos < 0) {
        throw new Error(`Preço inválido para o produto '${item.nome_produto}'.`);
      }
      totalCentavos += precoCentavos * quantidade;
    }

    const valorTotal = Number((totalCentavos / 100).toFixed(2));
    const [pedido] = await conexaoTransacao.query(
      `INSERT INTO pedido_compra
        (id_cliente, valor_total, status_pagamento)
       VALUES (?, ?, 'PENDENTE')`,
      [id_cliente, valorTotal]
    );

    for (const item of itens) {
      const quantidade = Number(item.quantidade);
      const precoUnitario = Number(item.preco);
      const subtotal = Number((Math.round(precoUnitario * 100) * quantidade / 100).toFixed(2));

      const [estoqueAtualizado] = await conexaoTransacao.query(
        'UPDATE produto SET estoque = estoque - ? WHERE id_produto = ? AND estoque >= ?',
        [quantidade, item.id_produto, quantidade]
      );
      if (estoqueAtualizado.affectedRows !== 1) {
        throw criarErro(409, `Estoque insuficiente para '${item.nome_produto}'.`);
      }

      await conexaoTransacao.query(`
        INSERT INTO item_pedido
          (id_pedido, id_produto, nome_produto, quantidade, preco_unitario, subtotal)
        VALUES (?, ?, ?, ?, ?, ?)
      `, [
        pedido.insertId,
        item.id_produto,
        item.nome_produto,
        quantidade,
        precoUnitario,
        subtotal
      ]);
    }

    const idsCarrinho = itens.map(item => item.id_carrinho);
    const placeholders = idsCarrinho.map(() => '?').join(', ');
    await conexaoTransacao.query(`
      UPDATE carrinho_de_compra
      SET status_produto = 'COMPRADO'
      WHERE id_cliente = ? AND status_produto = 'PENDENTE'
        AND id_carrinho IN (${placeholders})
    `, [id_cliente, ...idsCarrinho]);

    await conexaoTransacao.commit();
    transacaoIniciada = false;
    return {
      id_pedido: pedido.insertId,
      valor_total: valorTotal,
      status_pagamento: 'PENDENTE',
      forma_pagamento: null
    };
  } catch (error) {
    if (transacaoIniciada) {
      try {
        await conexaoTransacao.rollback();
      } catch (erroRollback) {
        error.erroRollback = erroRollback;
      }
    }
    throw error;
  } finally {
    conexaoTransacao.release();
  }
}

export async function pagarPedidoSimulado(id_cliente, id_pedido, formaPagamento) {
  const [resultado] = await conexao.query(`
    UPDATE pedido_compra
    SET status_pagamento = 'APROVADO_SIMULADO', forma_pagamento = ?
    WHERE id_cliente = ? AND id_pedido = ? AND status_pagamento = 'PENDENTE'
  `, [formaPagamento, id_cliente, id_pedido]);

  if (resultado.affectedRows === 1) {
    return {
      id_pedido,
      status_pagamento: 'APROVADO_SIMULADO',
      forma_pagamento: formaPagamento
    };
  }

  const [pedidos] = await conexao.query(
    'SELECT status_pagamento FROM pedido_compra WHERE id_cliente = ? AND id_pedido = ?',
    [id_cliente, id_pedido]
  );
  if (pedidos.length === 0) return null;

  const error = new Error('Este pedido já foi pago na simulação.');
  error.statusCode = 409;
  throw error;
}

export async function listarPedidosCliente(id_cliente) {
  const [rows] = await conexao.query(`
    SELECT p.id_pedido, p.valor_total, p.status_pagamento, p.forma_pagamento,
           p.data_pedido, i.id_item_pedido, i.nome_produto, i.quantidade,
           i.preco_unitario, i.subtotal
    FROM pedido_compra p
    LEFT JOIN item_pedido i ON i.id_pedido = p.id_pedido
    WHERE p.id_cliente = ?
    ORDER BY p.data_pedido DESC, p.id_pedido DESC
  `, [id_cliente]);

  return agruparPedidos(rows);
}

export async function buscarPedidoCliente(id_cliente, id_pedido) {
  const [rows] = await conexao.query(`
    SELECT p.id_pedido, p.valor_total, p.status_pagamento, p.forma_pagamento,
           p.data_pedido, i.id_item_pedido, i.nome_produto, i.quantidade,
           i.preco_unitario, i.subtotal
    FROM pedido_compra p
    LEFT JOIN item_pedido i ON i.id_pedido = p.id_pedido
    WHERE p.id_cliente = ? AND p.id_pedido = ?
  `, [id_cliente, id_pedido]);

  return agruparPedidos(rows)[0];
}
