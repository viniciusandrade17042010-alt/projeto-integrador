
-- ==================================================
-- PROJETO INTEGRADOR
-- ARQUIVO: db.sql
-- BANCO: projeto_integrador_vitor
-- ==================================================

CREATE DATABASE IF NOT EXISTS projeto_integrador;
USE projeto_integrador;


-- ==================================================
-- 1. TABELA CLIENTE
-- ==================================================

CREATE TABLE cliente (
    id_cliente INT AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(100) NOT NULL,
    cpf VARCHAR(14) NOT NULL UNIQUE,
    email VARCHAR(100) NOT NULL UNIQUE,
    telefone VARCHAR(20),
    endereco VARCHAR(100) NOT NULL,
    senha_hash VARCHAR(255) NOT NULL,
    verificado BOOLEAN DEFAULT FALSE,
    data_criacao TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);


-- ==================================================
-- 2. TABELA CONSULTA
-- ==================================================

CREATE TABLE consulta (
    id_consulta INT AUTO_INCREMENT PRIMARY KEY,
    id_cliente INT NOT NULL,
    assunto VARCHAR(100) NOT NULL,
    mensagem TEXT NOT NULL,
    data_consulta TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (id_cliente) REFERENCES cliente(id_cliente)
);


-- ==================================================
-- 3. TABELA CATEGORIA
-- ==================================================

CREATE TABLE categoria (
    categoria_id INT AUTO_INCREMENT PRIMARY KEY,
    nome_categoria VARCHAR(50) NOT NULL
);


-- ==================================================
-- 4. TABELA PRODUTO
-- ==================================================

CREATE TABLE produto (
    id_produto INT AUTO_INCREMENT PRIMARY KEY,
    nome_produto VARCHAR(100) NOT NULL,
    categoria_id INT NOT NULL,
    preco DECIMAL(10,2) NOT NULL,
    estoque INT NOT NULL,
    FOREIGN KEY (categoria_id) REFERENCES categoria(categoria_id)
);


-- ==================================================
-- 5. TABELA CARRINHO DE COMPRA
-- ==================================================

CREATE TABLE carrinho_de_compra (
    id_carrinho INT AUTO_INCREMENT PRIMARY KEY,
    id_cliente INT NOT NULL,
    id_produto INT NOT NULL,
    quantidade INT NOT NULL,
    status_produto ENUM(
        'PENDENTE',
        'COMPRADO',
        'CANCELADO'
    ) DEFAULT 'PENDENTE',
    FOREIGN KEY (id_cliente) REFERENCES cliente(id_cliente),
    FOREIGN KEY (id_produto) REFERENCES produto(id_produto)
);


-- ==================================================
-- 6. TABELA PEDIDO_COMPRA
-- ==================================================

CREATE TABLE pedido_compra (
    id_pedido INT AUTO_INCREMENT PRIMARY KEY,
    id_cliente INT NOT NULL,
    data_pedido TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    valor_total DECIMAL(10,2) NOT NULL,
    FOREIGN KEY (id_cliente) REFERENCES cliente(id_cliente)
);


-- ==================================================
-- 7. TABELA ITEM_PEDIDO
-- ==================================================

CREATE TABLE item_pedido (
    id_item_pedido INT AUTO_INCREMENT PRIMARY KEY,
    id_pedido INT NOT NULL,
    id_produto INT NOT NULL,
    nome_produto VARCHAR(100) NOT NULL,
    quantidade INT NOT NULL,
    preco_unitario DECIMAL(10,2) NOT NULL,
    subtotal DECIMAL(10,2) NOT NULL,
    FOREIGN KEY (id_pedido) REFERENCES pedido_compra(id_pedido),
    FOREIGN KEY (id_produto) REFERENCES produto(id_produto)
);


-- ==================================================
-- 8. TABELA NOTA_FISCAL
-- ==================================================

CREATE TABLE nota_fiscal (
    id_nota INT AUTO_INCREMENT PRIMARY KEY,
    id_pedido INT NOT NULL UNIQUE,
    chave_acesso VARCHAR(44) NOT NULL UNIQUE,
    data_emissao TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    valor_impostos DECIMAL(10,2) NOT NULL,
    FOREIGN KEY (id_pedido) REFERENCES pedido_compra(id_pedido)
);


-- ==================================================
-- INSERTS
-- ==================================================


-- 1. CLIENTES

INSERT INTO cliente
(nome, cpf, email, telefone, endereco, senha_hash, verificado)
VALUES
('Iago', '593.873.328-61', 'iagoamorim@gmail.com',
 '11978015861', 'R. das Acácias, 192 - Osasco',
 '$2y$10$hash_exemplo_cliente1', TRUE),

('Anna', '397.187.538-69', 'anna.henrique123@gmail.com',
 '11979605883', 'Rua das Palmeiras, 425 - Campinas',
 '$2y$10$hash_exemplo_cliente2', TRUE),

('Pedro', '438.966.178-77', 'pesilca@gmail.com',
 '11969798340', 'Travessa São Paulo, 2347 - São Paulo',
 '$2y$10$hash_exemplo_cliente3', FALSE);


-- 2. CONSULTAS

INSERT INTO consulta (id_cliente, assunto, mensagem)
VALUES
(1, 'Prazo de entrega para Osasco',
 'Gostaria de confirmar o prazo de entrega.'),

(2, 'Alteração de endereço',
 'Preciso confirmar se o entregador deixa na portaria.'),

(3, 'Confirmação de cadastro',
 'Ainda não recebi o link para verificar meu e-mail.');


-- 3. CATEGORIAS

INSERT INTO categoria (nome_categoria)
VALUES
('Física'),
('Óptica'),
('Robótica');


-- 4. PRODUTOS

INSERT INTO produto
(nome_produto, categoria_id, preco, estoque)
VALUES
('CONJUNTO LUZ - ENSINO ÓPTICA GEOMÉTRICA',
 2, 333.00, 50),

('Sensor de Radiação Térmica',
 1, 10471.00, 45),

('Conjunto robótica com microcontrolador - RB005',
 3, 1280.00, 30),

('Kit de Física - Ótica Compacto',
 2, 2668.00, 20);


-- 5. CARRINHO DE COMPRA

INSERT INTO carrinho_de_compra
(id_cliente, id_produto, quantidade, status_produto)
VALUES
(1, 2, 2, 'COMPRADO'),
(1, 4, 2, 'COMPRADO'),
(2, 3, 1, 'COMPRADO'),
(3, 1, 3, 'COMPRADO'),
(3, 2, 3, 'COMPRADO'),
(3, 4, 3, 'COMPRADO');


-- 6. PEDIDOS DE COMPRA

INSERT INTO pedido_compra (id_cliente, valor_total)
VALUES
(1, 26278.00),
(2, 1280.00),
(3, 40416.00);


-- 7. ITENS DOS PEDIDOS

INSERT INTO item_pedido
(id_pedido, id_produto, nome_produto,
 quantidade, preco_unitario, subtotal)
VALUES

(1, 2, 'Sensor de Radiação Térmica',
 2, 10471.00, 20942.00),

(1, 4, 'Kit de Física - Ótica Compacto',
 2, 2668.00, 5336.00),

(2, 3, 'Conjunto robótica com microcontrolador - RB005',
 1, 1280.00, 1280.00),

(3, 1, 'CONJUNTO LUZ - ENSINO ÓPTICA GEOMÉTRICA',
 3, 333.00, 999.00),

(3, 2, 'Sensor de Radiação Térmica',
 3, 10471.00, 31413.00),

(3, 4, 'Kit de Física - Ótica Compacto',
 3, 2668.00, 8004.00);


-- 8. NOTAS FISCAIS

INSERT INTO nota_fiscal
(id_pedido, chave_acesso, valor_impostos)
VALUES
(1, '25964775262372438459796783854686632687278851',
 53.96),

(2, '25964775262372438459796783854686632687278852',
 81.00),

(3, '25964775262372438459796783854686632687278853',
 161.98);


-- ==================================================
-- CONSULTAS SELECT
-- ==================================================


-- 1. LISTAR CLIENTES

SELECT * FROM cliente;


-- 2. LISTAR CONSULTAS

SELECT * FROM consulta;


-- 3. LISTAR CATEGORIAS

SELECT * FROM categoria;


-- 4. LISTAR PRODUTOS E CATEGORIAS

SELECT
    p.id_produto,
    p.nome_produto,
    c.nome_categoria,
    p.preco,
    p.estoque
FROM produto p
INNER JOIN categoria c
ON p.categoria_id = c.categoria_id;


-- 5. CONSULTAR CARRINHO DOS CLIENTES

SELECT
    c.nome AS cliente,
    p.nome_produto,
    cc.quantidade,
    p.preco,
    cc.quantidade * p.preco AS subtotal,
    cc.status_produto
FROM carrinho_de_compra cc
INNER JOIN cliente c
ON cc.id_cliente = c.id_cliente
INNER JOIN produto p
ON cc.id_produto = p.id_produto;


-- 6. CONSULTAR PRODUTOS PENDENTES

SELECT
    c.nome AS cliente,
    p.nome_produto,
    cc.quantidade,
    cc.status_produto
FROM carrinho_de_compra cc
INNER JOIN cliente c
ON cc.id_cliente = c.id_cliente
INNER JOIN produto p
ON cc.id_produto = p.id_produto
WHERE cc.status_produto = 'PENDENTE';


-- 7. LISTAR PEDIDOS DE COMPRA

SELECT
    pc.id_pedido,
    c.nome AS cliente,
    pc.data_pedido,
    pc.valor_total
FROM pedido_compra pc
INNER JOIN cliente c
ON pc.id_cliente = c.id_cliente;


-- 8. CONSULTAR PRODUTOS DOS PEDIDOS

SELECT
    pc.id_pedido,
    c.nome AS cliente,
    ip.nome_produto,
    ip.quantidade,
    ip.preco_unitario,
    ip.subtotal
FROM item_pedido ip
INNER JOIN pedido_compra pc
ON ip.id_pedido = pc.id_pedido
INNER JOIN cliente c
ON pc.id_cliente = c.id_cliente
ORDER BY pc.id_pedido;


-- 9. CONSULTAR NOTAS FISCAIS COMPLETAS

SELECT
    nf.id_nota,
    nf.chave_acesso,
    nf.data_emissao,
    c.nome AS nome_cliente,
    c.cpf,
    pc.id_pedido,
    ip.nome_produto,
    ip.quantidade,
    ip.preco_unitario,
    ip.subtotal,
    nf.valor_impostos,
    pc.valor_total
FROM nota_fiscal nf
INNER JOIN pedido_compra pc
ON nf.id_pedido = pc.id_pedido
INNER JOIN cliente c
ON pc.id_cliente = c.id_cliente
INNER JOIN item_pedido ip
ON pc.id_pedido = ip.id_pedido
ORDER BY nf.id_nota;


-- 10. CONSULTAR UMA NOTA FISCAL ESPECIFICA

SELECT
    nf.id_nota,
    nf.chave_acesso,
    nf.data_emissao,
    c.nome AS cliente,
    ip.nome_produto,
    ip.quantidade,
    ip.preco_unitario,
    ip.subtotal,
    nf.valor_impostos,
    pc.valor_total
FROM nota_fiscal nf
INNER JOIN pedido_compra pc
ON nf.id_pedido = pc.id_pedido
INNER JOIN cliente c
ON pc.id_cliente = c.id_cliente
INNER JOIN item_pedido ip
ON pc.id_pedido = ip.id_pedido
WHERE nf.id_nota = 1;


-- 11. TOTAL DE COMPRAS POR CLIENTE

SELECT
    c.id_cliente,
    c.nome,
    COUNT(pc.id_pedido) AS quantidade_pedidos,
    COALESCE(SUM(pc.valor_total), 0) AS total_compras
FROM cliente c
LEFT JOIN pedido_compra pc
ON c.id_cliente = pc.id_cliente
GROUP BY c.id_cliente, c.nome;


-- 12. CONSULTAR ESTOQUE

SELECT
    id_produto,
    nome_produto,
    estoque,
    preco
FROM produto
ORDER BY estoque ASC;


-- 13. CONSULTAR ATENDIMENTOS

SELECT
    co.id_consulta,
    c.nome AS cliente,
    co.assunto,
    co.mensagem,
    co.data_consulta
FROM consulta co
INNER JOIN cliente c
ON co.id_cliente = c.id_cliente;


-- 14. PRODUTOS MAIS VENDIDOS

SELECT
    p.id_produto,
    p.nome_produto,
    SUM(ip.quantidade) AS quantidade_vendida,
    SUM(ip.subtotal) AS valor_total_vendido
FROM item_pedido ip
INNER JOIN produto p
ON ip.id_produto = p.id_produto
GROUP BY p.id_produto, p.nome_produto
ORDER BY quantidade_vendida DESC;


-- ==================================================
-- COMANDOS UPDATE
-- ==================================================


-- ALTERAR STATUS PARA COMPRADO

UPDATE carrinho_de_compra
SET status_produto = 'COMPRADO'
WHERE id_carrinho = 1;


-- ALTERAR STATUS PARA CANCELADO

UPDATE carrinho_de_compra
SET status_produto = 'CANCELADO'
WHERE id_carrinho = 2;


-- ALTERAR STATUS PARA PENDENTE

UPDATE carrinho_de_compra
SET status_produto = 'PENDENTE'
WHERE id_carrinho = 3;


-- ATUALIZAR ESTOQUE COM VALIDACAO

UPDATE produto
SET estoque = estoque - 2
WHERE id_produto = 2
AND estoque >= 2;

ALTER TABLE produto 
ADD  column caminho_imagem VARCHAR (200)

USE projeto_integrador;
INSERT IGNORE INTO produto (id_produto, nome_produto, categoria_id, preco, estoque) VALUES
(1, 'Conjunto eletromagnetismo', 'Física', 159.90, 30),
(2, 'Conjunto Lentes', 'Óptica', 78.00, 30),
(3, 'Kit Arduíno', 'Robótica', 95.90, 28),
(4, 'Kit lançamento Horizontal', 'Física', 610.50, 25),
(5, 'Kit equipamentos Arduíno', 'Robótica', 455.90, 15),
(6, 'Kit microscópio', 'Óptica', 200.00, 20);

USE projeto_integrador;
ALTER TABLE cliente ADD COLUMN senha_hash VARCHAR(255) NOT NULL DEFAULT '';

SELECT * FROM produto;
