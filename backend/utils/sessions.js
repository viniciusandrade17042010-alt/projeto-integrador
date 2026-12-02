// Cria e valida tokens assinados com validade de 24 horas.
import { createHmac, timingSafeEqual } from 'node:crypto';

const TOKEN_LIFETIME_MS = 24 * 60 * 60 * 1000;

function getSecret() {
  const secret = process.env.SESSION_SECRET;
  if (!secret || Buffer.byteLength(secret) < 32) {
    const error = new Error('SESSION_SECRET deve ter pelo menos 32 caracteres.');
    error.code = 'CONFIG_SESSION_SECRET';
    throw error;
  }
  return secret;
}

function sign(payload, secret) {
  return createHmac('sha256', secret).update(payload).digest('base64url');
}

export function criarTokenSessao(idCliente) {
  if (!Number.isSafeInteger(Number(idCliente)) || Number(idCliente) <= 0) {
    throw new TypeError('ID de cliente inválido para criar sessão.');
  }

  const payload = Buffer.from(JSON.stringify({
    sub: Number(idCliente),
    exp: Date.now() + TOKEN_LIFETIME_MS
  })).toString('base64url');
  return `${payload}.${sign(payload, getSecret())}`;
}

export function verificarTokenSessao(token) {
  const [payload, signature, extra] = String(token || '').split('.');
  if (!payload || !signature || extra !== undefined) {
    throw new Error('Token inválido.');
  }

  const expectedSignature = Buffer.from(sign(payload, getSecret()));
  const receivedSignature = Buffer.from(signature);
  if (
    expectedSignature.length !== receivedSignature.length
    || !timingSafeEqual(expectedSignature, receivedSignature)
  ) {
    throw new Error('Token inválido.');
  }

  let claims;
  try {
    claims = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
  } catch {
    throw new Error('Token inválido.');
  }

  if (
    !Number.isSafeInteger(claims.sub)
    || claims.sub <= 0
    || !Number.isSafeInteger(claims.exp)
    || claims.exp <= Date.now()
  ) {
    throw new Error('Sessão inválida ou expirada.');
  }

  return { id_cliente: claims.sub };
}
