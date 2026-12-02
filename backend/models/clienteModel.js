// Operacoes SQL relacionadas ao cadastro e autenticacao de clientes.
import conexao from '../config/db.js';

export const ClienteModel = {
  async criar({ nome, cpf, email, telefone, endereco, senhaHash }) {
    const sql = 'INSERT INTO cliente (nome, cpf, email, telefone, endereco, senha_hash) VALUES (?, ?, ?, ?, ?, ?)';
    const [resposta] = await conexao.query(sql, [nome, cpf, email, telefone, endereco, senhaHash]);
    return resposta.insertId;
  },

  async autenticar(email) {
    const sql = 'SELECT id_cliente, nome, email, senha_hash FROM cliente WHERE email = ?';
    const [resultado] = await conexao.query(sql, [email]);
    return resultado[0];
  },

  async buscarPorId(id) {
    const sql = 'SELECT id_cliente, nome, cpf, email, telefone, endereco, data_criacao FROM cliente WHERE id_cliente = ?';
    const [resultado] = await conexao.query(sql, [id]);
    return resultado[0];
  },

  async atualizarSenhaHash(id, senhaHash) {
    await conexao.query('UPDATE cliente SET senha_hash = ? WHERE id_cliente = ?', [senhaHash, id]);
  },

  async atualizar(id, { nome, cpf, email, telefone, endereco }) {
    const sql = 'UPDATE cliente SET nome=?, cpf=?, email=?, telefone=?, endereco=? WHERE id_cliente=?';
    const [resposta] = await conexao.query(sql, [nome, cpf, email, telefone, endereco, id]);
    return resposta.affectedRows > 0;
  },

  async deletar(id) {
    const sql = 'DELETE FROM cliente WHERE id_cliente = ?';
    const [resposta] = await conexao.query(sql, [id]);
    return resposta.affectedRows > 0;
  }
};