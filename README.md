# Projeto Integrador

## Executar a API

1. Copie `.env.example` para `.env` e informe os dados do MySQL acessível a partir desta máquina.
2. Gere um segredo de sessão com `node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"` e defina-o em `SESSION_SECRET`.
3. Execute `npm run dev`. A API inicia na porta `3000` (ou na porta definida por `PORT`).

O banco precisa conter as tabelas `cliente`, `categoria`, `produto`, `carrinho_de_compra`, `pedido_compra` e `item_pedido`, com as colunas usadas pelos modelos. O script SQL antigo não está incluído nesta cópia; não tente aplicar uma migração automaticamente no banco remoto.

## Comportamento atual

- Cadastro armazena novas senhas com `scrypt`. Senhas antigas em texto puro são atualizadas ao primeiro login válido.
- Login retorna um token Bearer com validade de 24 horas. O frontend o envia nas operações de cliente e carrinho.
- Alterações de produtos estão desativadas até existir um fluxo administrativo.
- Registrar o carrinho cria pedido pendente e itens, atualiza estoque e marca os itens como comprados em uma transação. Em **Meus pedidos**, Pix e cartão podem ser simulados para marcar um pedido como pago; não são solicitados dados financeiros nem processadas cobranças reais.
- **Meus pedidos** separa pagamentos pendentes do histórico de pagos. Para atualizar um banco já existente com os campos de pagamento de demonstração, execute `pagamento_simulado.sql` no HeidiSQL.
- `npm test` executa os testes unitários das funções de senha, sessão e validação.
