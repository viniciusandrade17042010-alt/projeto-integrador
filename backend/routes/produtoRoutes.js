// Define os endpoints do catalogo e bloqueia alteracoes administrativas.
import { Router } from 'express';
import { ProdutoController } from '../controllers/produtoController.js';
import { validarParamId } from '../middlewares/validacaoMiddleware.js';
import { bloquearEscritasDeProdutos } from '../middlewares/autenticacaoMiddleware.js';

const router = Router();

router.post('/', bloquearEscritasDeProdutos);
router.get('/', ProdutoController.listar);
router.get('/:id', validarParamId('id'), ProdutoController.buscarPorId);
router.put('/:id', bloquearEscritasDeProdutos);
router.delete('/:id', bloquearEscritasDeProdutos);
export default router;