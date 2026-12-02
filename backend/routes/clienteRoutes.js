// Define os endpoints publicos e protegidos de clientes.
import { Router } from 'express';
import { ClienteController } from '../controllers/clienteController.js';
import { validarParamId } from '../middlewares/validacaoMiddleware.js';
import {
  exigirAutenticacao,
  exigirProprioCliente
} from '../middlewares/autenticacaoMiddleware.js';

const router = Router();

router.post('/', ClienteController.cadastrar);
router.post('/login', ClienteController.login);
router.get('/', ClienteController.listar);
router.get('/:id', exigirAutenticacao, validarParamId('id'), exigirProprioCliente, ClienteController.buscarPorId);
router.put('/:id', exigirAutenticacao, validarParamId('id'), exigirProprioCliente, ClienteController.atualizar);
router.delete('/:id', exigirAutenticacao, validarParamId('id'), exigirProprioCliente, ClienteController.deletar);

export default router;