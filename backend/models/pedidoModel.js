// Finaliza o carrinho em uma transacao: pedido, itens e baixa de estoque.
import conexao from '../config/db.js';

function criarErro(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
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
      'INSERT INTO pedido_compra (id_cliente, valor_total) VALUES (?, ?)',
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
    return { id_pedido: pedido.insertId, valor_total: valorTotal };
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
