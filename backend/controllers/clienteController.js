// Controlador de cadastro, autenticacao e dados dos clientes.
import { ClienteModel } from '../models/clienteModel.js';
import { hashPassword, verifyPassword } from '../utils/passwords.js';
import { criarTokenSessao } from '../utils/sessions.js';

export const ClienteController = {
  async cadastrar(req, res, next) {
    try {
      const { nome, cpf, email, telefone, endereco, senha } = req.body || {};
      const nomeLimpo = typeof nome === 'string' ? nome.trim() : '';
      const cpfLimpo = typeof cpf === 'string' ? cpf.trim() : '';
      const emailLimpo = typeof email === 'string' ? email.trim().toLowerCase() : '';
      const enderecoLimpo = typeof endereco === 'string' ? endereco.trim() : '';
      const telefoneLimpo = typeof telefone === 'string' ? telefone.trim() : '';

      if (
        !nomeLimpo
        || !/^\d{11}$/.test(cpfLimpo.replace(/\D/g, ''))
        || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailLimpo)
        || !enderecoLimpo
        || typeof senha !== 'string'
        || senha.length < 8
      ) {
        return res.status(400).json({
          message: 'Informe nome, CPF válido, e-mail válido, endereço e senha com ao menos 8 caracteres.'
        });
      }

      const senhaHash = await hashPassword(senha);
      const id = await ClienteModel.criar({
        nome: nomeLimpo,
        cpf: cpfLimpo,
        email: emailLimpo,
        telefone: telefoneLimpo || null,
        endereco: enderecoLimpo,
        senhaHash
      });

      return res.status(201).json({
        id_cliente: id,
        message: 'Cliente cadastrado com sucesso!'
      });
    } catch (error) {
      if (error.code === 'ER_DUP_ENTRY') {
        return res.status(409).json({ message: 'Já existe um cliente com esse CPF ou e-mail.' });
      }
      error.customMessage = 'Erro ao cadastrar cliente';
      next(error);
    }
  },

  async login(req, res, next) {
    try {
      const { email, senha } = req.body || {};
      if (typeof email !== 'string' || typeof senha !== 'string') {
        return res.status(400).json({ message: 'Informe e-mail e senha.' });
      }

      const usuario = await ClienteModel.autenticar(email.trim().toLowerCase());

      if (!usuario) {
        return res.status(401).json({ erro: 'E-mail ou senha inválidos!' });
      }

      const verificacao = await verifyPassword(senha, usuario.senha_hash);
      if (!verificacao.valid) {
        return res.status(401).json({ erro: 'E-mail ou senha inválidos!' });
      }

      if (verificacao.needsRehash) {
        await ClienteModel.atualizarSenhaHash(usuario.id_cliente, await hashPassword(senha));
      }

      const { senha_hash, ...dadosUsuario } = usuario;
      return res.status(200).json({
        usuario: dadosUsuario,
        token: criarTokenSessao(usuario.id_cliente)
      });
    } catch (error) {
      error.customMessage = 'Erro ao realizar login';
      next(error);
    }
  },

  async listar(req, res, next) {
    return res.status(403).json({ message: 'A listagem de clientes está desativada.' });
  },

  async buscarPorId(req, res, next) {
    try {
      const id = Number(req.params.id);
      const cliente = await ClienteModel.buscarPorId(id);

      if (!cliente) {
        return res.status(404).json({ erro: 'Cliente não encontrado...' });
      }

      return res.status(200).json(cliente);
    } catch (error) {
      error.customMessage = 'Erro ao buscar cliente';
      next(error);
    }
  },

  async atualizar(req, res, next) {
    try {
      const id = Number(req.params.id);
      const { nome, cpf, email, telefone, endereco } = req.body || {};
      const nomeLimpo = typeof nome === 'string' ? nome.trim() : '';
      const cpfLimpo = typeof cpf === 'string' ? cpf.trim() : '';
      const emailLimpo = typeof email === 'string' ? email.trim().toLowerCase() : '';
      const enderecoLimpo = typeof endereco === 'string' ? endereco.trim() : '';
      const telefoneLimpo = typeof telefone === 'string' ? telefone.trim() : '';

      if (
        !nomeLimpo
        || !/^\d{11}$/.test(cpfLimpo.replace(/\D/g, ''))
        || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailLimpo)
        || !enderecoLimpo
      ) {
        return res.status(400).json({ message: 'Informe nome, CPF válido, e-mail válido e endereço.' });
      }

      const atualizado = await ClienteModel.atualizar(id, {
        nome: nomeLimpo,
        cpf: cpfLimpo,
        email: emailLimpo,
        telefone: telefoneLimpo || null,
        endereco: enderecoLimpo
      });

      if (atualizado) {
        return res.json({ message: 'Cliente atualizado com sucesso!' });
      }
      return res.status(404).json({ message: 'Cliente não encontrado' });
    } catch (error) {
      if (error.code === 'ER_DUP_ENTRY') {
        return res.status(409).json({ message: 'Já existe um cliente com esse CPF ou e-mail.' });
      }
      error.customMessage = 'Erro ao atualizar cliente';
      next(error);
    }
  },

  async deletar(req, res, next) {
    try {
      const id = Number(req.params.id);
      const excluido = await ClienteModel.deletar(id);

      if (excluido) {
        return res.json({ message: 'Cliente excluído com sucesso!' });
      }
      return res.status(404).json({ message: 'Cliente não encontrado' });
    } catch (error) {
      if (error.code === 'ER_ROW_IS_REFERENCED_2') {
        return res.status(409).json({ message: 'Não é possível excluir um cliente com pedidos ou itens vinculados.' });
      }
      error.customMessage = 'Erro ao excluir cliente';
      next(error);
    }
  }
};