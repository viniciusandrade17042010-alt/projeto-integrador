// Define os endpoints autenticados de carrinho e finalizacao.
import { Router } from 'express';
import { CarrinhoController } from '../controllers/carrinhoController.js';
import { validarParamId } from '../middlewares/validacaoMiddleware.js';
import {
  exigirAutenticacao,
  exigirProprioCliente
} from '../middlewares/autenticacaoMiddleware.js';

const router = Router();

router.post('/finalizar', exigirAutenticacao, CarrinhoController.finalizar);
router.post('/', exigirAutenticacao, CarrinhoController.adicionar);
router.get('/:id_cliente', exigirAutenticacao, validarParamId('id_cliente'), exigirProprioCliente, CarrinhoController.listarPorCliente);
router.put('/:id_carrinho', exigirAutenticacao, validarParamId('id_carrinho'), CarrinhoController.atualizarQuantidade);
router.delete('/:id_carrinho', exigirAutenticacao, validarParamId('id_carrinho'), CarrinhoController.remover);

export default router;