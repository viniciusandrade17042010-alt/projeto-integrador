import { Router } from 'express';
import { PedidoController } from '../controllers/pedidoController.js';
import { exigirAutenticacao } from '../middlewares/autenticacaoMiddleware.js';
import { validarParamId } from '../middlewares/validacaoMiddleware.js';

const router = Router();

router.get('/', exigirAutenticacao, PedidoController.listar);
router.post('/:id_pedido/pagar', exigirAutenticacao, validarParamId('id_pedido'), PedidoController.pagar);
router.get('/:id_pedido', exigirAutenticacao, validarParamId('id_pedido'), PedidoController.buscarPorId);

export default router;
