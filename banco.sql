-- Migracao aditiva do esquema para a API atual.
-- Execute uma vez no banco projeto_integrador depois de fazer um backup.
-- Este arquivo nao apaga tabelas nem registros existentes.

CREATE DATABASE IF NOT EXISTS projeto_integrador;
USE projeto_integrador;

CREATE TABLE IF NOT EXISTS cliente (
    id_cliente INT AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(100) NOT NULL,
    cpf VARCHAR(14) NOT NULL UNIQUE,
    email VARCHAR(100) NOT NULL UNIQUE,
    telefone VARCHAR(20),
    endereco VARCHAR(100),
    senha_hash VARCHAR(255) NULL,
    data_criacao TIMESTAMP NULL
);

ALTER TABLE cliente
    ADD COLUMN IF NOT EXISTS senha_hash VARCHAR(255) NULL,
    ADD COLUMN IF NOT EXISTS data_criacao TIMESTAMP NULL;

CREATE TABLE IF NOT EXISTS cadastro (
    id_cadastro INT AUTO_INCREMENT PRIMARY KEY,
    id_cliente INT NOT NULL,
    data_criacao TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_cadastro_cliente
        FOREIGN KEY (id_cliente) REFERENCES cliente(id_cliente)
);

CREATE TABLE IF NOT EXISTS login (
    id_login INT AUTO_INCREMENT PRIMARY KEY,
    id_cliente INT NOT NULL,
    email_acesso VARCHAR(100) NOT NULL UNIQUE,
    senha_hash VARCHAR(255) NOT NULL,
    verificado BOOLEAN DEFAULT FALSE,
    CONSTRAINT fk_login_cliente
        FOREIGN KEY (id_cliente) REFERENCES cliente(id_cliente)
);

CREATE TABLE IF NOT EXISTS consulta (
    id_consulta INT AUTO_INCREMENT PRIMARY KEY,
    id_cliente INT NOT NULL,
    assunto VARCHAR(100) NOT NULL,
    mensagem TEXT NOT NULL,
    data_consulta TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_consulta_cliente
        FOREIGN KEY (id_cliente) REFERENCES cliente(id_cliente)
);

CREATE TABLE IF NOT EXISTS categoria (
    categoria_id INT AUTO_INCREMENT PRIMARY KEY,
    nome_categoria VARCHAR(50) NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS produto (
    id_produto INT AUTO_INCREMENT PRIMARY KEY,
    nome_produto VARCHAR(100) NOT NULL,
    categoria VARCHAR(50) NULL,
    categoria_id INT NULL,
    preco DECIMAL(10,2) NOT NULL,
    estoque INT NOT NULL,
    caminho_imagem VARCHAR(500) NULL
);

ALTER TABLE produto
    ADD COLUMN IF NOT EXISTS categoria_id INT NULL,
    ADD COLUMN IF NOT EXISTS caminho_imagem VARCHAR(500) NULL;

SET @produto_categoria_legada_existe = (
    SELECT COUNT(*)
    FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'produto'
      AND COLUMN_NAME = 'categoria'
);

SET @migrar_categorias_sql = IF(
    @produto_categoria_legada_existe > 0,
    'INSERT IGNORE INTO categoria (nome_categoria) SELECT DISTINCT TRIM(categoria) FROM produto WHERE categoria IS NOT NULL AND LENGTH(TRIM(categoria)) > 0',
    'SELECT 1'
);
PREPARE migrar_categorias_stmt FROM @migrar_categorias_sql;
EXECUTE migrar_categorias_stmt;
DEALLOCATE PREPARE migrar_categorias_stmt;

INSERT IGNORE INTO categoria (nome_categoria) VALUES ('Geral');

SET @mapear_categorias_sql = IF(
    @produto_categoria_legada_existe > 0,
    'UPDATE produto p JOIN categoria c ON c.nome_categoria = TRIM(p.categoria) SET p.categoria_id = c.categoria_id WHERE p.categoria_id IS NULL AND p.categoria IS NOT NULL AND LENGTH(TRIM(p.categoria)) > 0',
    'SELECT 1'
);
PREPARE mapear_categorias_stmt FROM @mapear_categorias_sql;
EXECUTE mapear_categorias_stmt;
DEALLOCATE PREPARE mapear_categorias_stmt;

UPDATE produto p
JOIN categoria c ON c.nome_categoria = 'Geral'
SET p.categoria_id = c.categoria_id
WHERE p.categoria_id IS NULL;

ALTER TABLE produto
    MODIFY COLUMN categoria_id INT NOT NULL;

SET @produto_categoria_fk_existe = (
    SELECT COUNT(*)
    FROM information_schema.KEY_COLUMN_USAGE
    WHERE CONSTRAINT_SCHEMA = DATABASE()
      AND TABLE_NAME = 'produto'
      AND COLUMN_NAME = 'categoria_id'
      AND REFERENCED_TABLE_NAME = 'categoria'
);

SET @produto_categoria_fk_sql = IF(
    @produto_categoria_fk_existe > 0,
    'SELECT 1',
    'ALTER TABLE produto ADD CONSTRAINT fk_produto_categoria FOREIGN KEY (categoria_id) REFERENCES categoria(categoria_id)'
);
PREPARE produto_categoria_fk_stmt FROM @produto_categoria_fk_sql;
EXECUTE produto_categoria_fk_stmt;
DEALLOCATE PREPARE produto_categoria_fk_stmt;

CREATE TABLE IF NOT EXISTS carrinho_de_compra (
    id_carrinho INT AUTO_INCREMENT PRIMARY KEY,
    id_cliente INT NOT NULL,
    id_produto INT NOT NULL,
    quantidade INT NOT NULL,
    status_produto ENUM('PENDENTE', 'COMPRADO') NOT NULL DEFAULT 'PENDENTE',
    CONSTRAINT fk_carrinho_cliente
        FOREIGN KEY (id_cliente) REFERENCES cliente(id_cliente),
    CONSTRAINT fk_carrinho_produto
        FOREIGN KEY (id_produto) REFERENCES produto(id_produto)
);

ALTER TABLE carrinho_de_compra
    ADD COLUMN IF NOT EXISTS status_produto
        ENUM('PENDENTE', 'COMPRADO') NOT NULL DEFAULT 'PENDENTE';

CREATE TABLE IF NOT EXISTS pedido_compra (
    id_pedido INT AUTO_INCREMENT PRIMARY KEY,
    id_cliente INT NOT NULL,
    valor_total DECIMAL(10,2) NOT NULL,
    status_pagamento ENUM('PENDENTE', 'APROVADO_SIMULADO') NOT NULL DEFAULT 'PENDENTE',
    forma_pagamento ENUM('PIX_SIMULADO', 'CARTAO_SIMULADO') NULL,
    data_pedido TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_pedido_cliente
        FOREIGN KEY (id_cliente) REFERENCES cliente(id_cliente)
);

ALTER TABLE pedido_compra
    ADD COLUMN IF NOT EXISTS status_pagamento
        ENUM('PENDENTE', 'APROVADO_SIMULADO') NOT NULL DEFAULT 'PENDENTE',
    ADD COLUMN IF NOT EXISTS forma_pagamento
        ENUM('PIX_SIMULADO', 'CARTAO_SIMULADO') NULL;

CREATE TABLE IF NOT EXISTS item_pedido (
    id_item_pedido INT AUTO_INCREMENT PRIMARY KEY,
    id_pedido INT NOT NULL,
    id_produto INT NULL,
    nome_produto VARCHAR(100) NOT NULL,
    quantidade INT NOT NULL,
    preco_unitario DECIMAL(10,2) NOT NULL,
    subtotal DECIMAL(10,2) NOT NULL,
    CONSTRAINT fk_item_pedido_pedido
        FOREIGN KEY (id_pedido) REFERENCES pedido_compra(id_pedido),
    CONSTRAINT fk_item_pedido_produto
        FOREIGN KEY (id_produto) REFERENCES produto(id_produto)
        ON DELETE SET NULL
);

-- Recupera datas e senhas legadas, se existirem, sem sobrescrever dados atuais.
UPDATE cliente c
JOIN (
    SELECT id_cliente, MIN(data_criacao) AS data_criacao
    FROM cadastro
    GROUP BY id_cliente
) ca ON ca.id_cliente = c.id_cliente
SET c.data_criacao = ca.data_criacao
WHERE c.data_criacao IS NULL;

UPDATE cliente
SET data_criacao = CURRENT_TIMESTAMP
WHERE data_criacao IS NULL;

ALTER TABLE cliente
    MODIFY COLUMN data_criacao TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP;

UPDATE cliente c
JOIN login l ON l.id_cliente = c.id_cliente
SET c.senha_hash = l.senha_hash
WHERE c.senha_hash IS NULL;
