// Operacoes SQL do catalogo de produtos e suas categorias.
import conexao from '../config/db.js';

export const ProdutoModel = {
  async criar({ nome_produto, categoria_id, preco, estoque, caminho_imagem }) {
    const sql = `
      INSERT INTO produto (nome_produto, categoria_id, preco, estoque, caminho_imagem)
      VALUES (?, ?, ?, ?, ?)
    `;
    const [resposta] = await conexao.query(sql, [
      nome_produto,
      categoria_id,
      preco,
      estoque,
      caminho_imagem || null
    ]);
    return resposta.insertId;
  },

  async listarTodos() {
    const sql = `
      SELECT p.id_produto, p.nome_produto, p.categoria_id,
             c.nome_categoria AS categoria, p.preco, p.estoque, p.caminho_imagem
      FROM produto p
      INNER JOIN categoria c ON c.categoria_id = p.categoria_id
    `;
    const [resposta] = await conexao.query(sql);
    return resposta;
  },

  async buscarPorId(id) {
    const sql = `
      SELECT p.id_produto, p.nome_produto, p.categoria_id,
             c.nome_categoria AS categoria, p.preco, p.estoque, p.caminho_imagem
      FROM produto p
      INNER JOIN categoria c ON c.categoria_id = p.categoria_id
      WHERE p.id_produto = ?
    `;
    const [resultado] = await conexao.query(sql, [id]);
    return resultado[0];
  },

  async buscarEstoqueENome(id_produto) {
    const sql = 'SELECT estoque, nome_produto FROM produto WHERE id_produto = ?';
    const [rows] = await conexao.query(sql, [id_produto]);
    return rows[0];
  },

  async atualizar(id, { nome_produto, categoria_id, preco, estoque, caminho_imagem }) {
    const sql = `
      UPDATE produto
      SET nome_produto = ?, categoria_id = ?, preco = ?, estoque = ?, caminho_imagem = ?
      WHERE id_produto = ?
    `;
    const [resposta] = await conexao.query(sql, [
      nome_produto,
      categoria_id,
      preco,
      estoque,
      caminho_imagem || null,
      id
    ]);
    return resposta.affectedRows > 0;
  },

  async deletar(id) {
    const sql = 'DELETE FROM produto WHERE id_produto = ?';
    const [resposta] = await conexao.query(sql, [id]);
    return resposta.affectedRows > 0;
  }
};