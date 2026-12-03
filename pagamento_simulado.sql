-- Atualiza o banco existente para registrar pagamentos de demonstracao.
-- Execute uma vez no banco projeto_integrador. Nenhum dado ou tabela e apagado.
USE projeto_integrador;

ALTER TABLE pedido_compra
    ADD COLUMN IF NOT EXISTS status_pagamento
        ENUM('PENDENTE', 'APROVADO_SIMULADO') NOT NULL DEFAULT 'PENDENTE',
    ADD COLUMN IF NOT EXISTS forma_pagamento
        ENUM('PIX_SIMULADO', 'CARTAO_SIMULADO') NULL;
