// Middleware final que registra e padroniza os erros da API.
export const errorHandler = (err, req, res, next) => {
  console.error('[ERRO NO SERVIDOR]:', err);
  const status = err.statusCode || err.status || 500;
  const message = status < 500 && err.message
    ? err.message
    : err.customMessage || 'Erro interno no servidor';

  return res.status(status).json({
    message,
    error: status < 500 ? err.message : undefined
  });
};