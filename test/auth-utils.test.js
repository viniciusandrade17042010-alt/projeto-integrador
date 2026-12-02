// Testes unitarios das utilidades de senha, sessao e validacao.
import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { hashPassword, verifyPassword } from '../backend/utils/passwords.js';
import { criarTokenSessao, verificarTokenSessao } from '../backend/utils/sessions.js';
import { isPositiveInteger } from '../backend/utils/validacoes.js';

const previousSecret = process.env.SESSION_SECRET;
process.env.SESSION_SECRET = 'test-session-secret-with-more-than-32-characters';

after(() => {
  if (previousSecret === undefined) delete process.env.SESSION_SECRET;
  else process.env.SESSION_SECRET = previousSecret;
});

test('hash de senha pode ser validado sem armazenar a senha original', async () => {
  const hash = await hashPassword('senha-segura-123');
  assert.notEqual(hash, 'senha-segura-123');
  assert.deepEqual(await verifyPassword('senha-segura-123', hash), {
    valid: true,
    needsRehash: false
  });
  assert.equal((await verifyPassword('senha-incorreta', hash)).valid, false);
});

test('senha antiga em texto é aceita para migração após login', async () => {
  assert.deepEqual(await verifyPassword('senha-antiga', 'senha-antiga'), {
    valid: true,
    needsRehash: true
  });
  assert.equal((await verifyPassword('incorreta', 'senha-antiga')).valid, false);
});

test('token de sessão assinado valida o cliente e rejeita alteração', () => {
  const token = criarTokenSessao(42);
  assert.deepEqual(verificarTokenSessao(token), { id_cliente: 42 });
  assert.throws(() => verificarTokenSessao(`${token}x`), /Token inválido/);
});

test('quantidade do carrinho deve ser inteiro positivo', () => {
  assert.equal(isPositiveInteger(2), true);
  assert.equal(isPositiveInteger(0), false);
  assert.equal(isPositiveInteger(1.5), false);
  assert.equal(isPositiveInteger('2'), true);
});
