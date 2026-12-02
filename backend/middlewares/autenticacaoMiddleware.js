// Middlewares de autenticacao, autorizacao e bloqueio administrativo.
import { verificarTokenSessao } from '../utils/sessions.js';

export function exigirAutenticacao(req, res, next) {
  const authorization = req.get('authorization') || '';
  const [scheme, token, extra] = authorization.split(' ');

  if (scheme !== 'Bearer' || !token || extra) {
    return res.status(401).json({ message: 'Autenticação necessária.' });
  }

  try {
    req.usuario = verificarTokenSessao(token);
    return next();
  } catch (error) {
    if (error.code === 'CONFIG_SESSION_SECRET') return next(error);
    return res.status(401).json({ message: 'Sessão inválida ou expirada.' });
  }
}

export function exigirProprioCliente(req, res, next) {
  if (Number(req.params.id_cliente || req.params.id) !== req.usuario.id_cliente) {
    return res.status(403).json({ message: 'Acesso permitido somente aos próprios dados.' });
  }
  return next();
}

export function bloquearEscritasDeProdutos(req, res) {
  return res.status(403).json({
    message: 'Operações administrativas de produtos estão desativadas.'
  });
}
