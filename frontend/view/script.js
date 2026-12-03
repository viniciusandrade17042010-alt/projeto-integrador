// Configuracao da API e das chaves usadas para persistir a sessao no navegador.
const API_URL = 'http://localhost:3000';
const TOKEN_KEY = 'token_sessao';
const USER_KEY = 'usuario';

// Recupera o usuario salvo e limpa dados inconsistentes antes de iniciar a pagina.
function carregarUsuarioLocal() {
  if (!localStorage.getItem(TOKEN_KEY)) {
    localStorage.removeItem(USER_KEY);
    return null;
  }
  try {
    return JSON.parse(localStorage.getItem(USER_KEY)) || null;
  } catch {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    return null;
  }
}

let usuarioLogado = carregarUsuarioLocal();
let categoriaAtual = 'Todos';
let termoBusca = '';

// Centraliza as requisicoes e envia o token de autenticacao quando ele existir.
async function apiFetch(url, options = {}) {
  const headers = new Headers(options.headers || {});
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) headers.set('Authorization', `Bearer ${token}`);
  try {
    return await fetch(url, { ...options, headers });
  } catch (erro) {
    if (erro instanceof TypeError) {
      throw new Error('Não foi possível conectar à API. Verifique se ela está em execução.');
    }
    throw erro;
  }
}

async function lerResposta(resposta) {
  // Converte a resposta JSON e transforma falhas HTTP em erros apresentados ao usuario.
  const dados = await resposta.json();
  if (!resposta.ok) {
    throw new Error(dados.message || dados.erro || 'A solicitação falhou.');
  }
  return dados;
}

window.onload = () => {
  atualizarInterfaceUsuario();
  if (usuarioLogado) carregarCarrinho().catch(mostrarErro);
};

// --- CARROSSEL ---
let slideAtual = 0;
const slides = document.querySelectorAll('.slide');

function mudarSlide(direcao) {
  slides[slideAtual].classList.remove('ativo');
  slideAtual = (slideAtual + direcao + slides.length) % slides.length;
  slides[slideAtual].classList.add('ativo');
}
setInterval(() => mudarSlide(1), 5000);

// --- LOGIN & CADASTRO ---
function alternarAuth(tipo) {
  document.getElementById('box-login').style.display = tipo === 'login' ? 'block' : 'none';
  document.getElementById('box-cadastro').style.display = tipo === 'cadastro' ? 'block' : 'none';
}

async function fazerCadastro(e) {
  e.preventDefault();
  const payload = {
    nome: document.getElementById('cad-nome').value.trim(),
    cpf: document.getElementById('cad-cpf').value.trim(),
    email: document.getElementById('cad-email').value.trim(),
    telefone: document.getElementById('cad-telefone').value.trim(),
    endereco: document.getElementById('cad-endereco').value.trim(),
    senha: document.getElementById('cad-senha').value
  };

  try {
    const dados = await lerResposta(await apiFetch(`${API_URL}/cliente`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    }));
    alert(dados.message || 'Conta criada com sucesso! Entre com seus dados.');
    alternarAuth('login');
  } catch (erro) {
    console.error('Erro ao cadastrar cliente:', erro);
    mostrarErro(erro);
  }
}

async function fazerLogin(e) {
  e.preventDefault();
  const email = document.getElementById('login-email').value;
  const senha = document.getElementById('login-senha').value;

  try {
    const dados = await lerResposta(await apiFetch(`${API_URL}/cliente/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, senha })
    }));
    localStorage.setItem(TOKEN_KEY, dados.token);
    usuarioLogado = dados.usuario;
    localStorage.setItem(USER_KEY, JSON.stringify(usuarioLogado));
    atualizarInterfaceUsuario();
    await carregarCarrinho().catch(erro => {
      console.error('Erro ao carregar o carrinho após login:', erro);
      mostrarErro(erro);
    });
    fecharModal('modal-auth');
  } catch (erro) {
    console.error('Erro ao realizar login:', erro);
    mostrarErro(erro);
  }
}

function logout() {
  usuarioLogado = null;
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  atualizarInterfaceUsuario();
  document.getElementById('contador-carrinho').textContent = '0';
  document.getElementById('lista-carrinho').replaceChildren();
  document.getElementById('valor-total').textContent = '0,00';
}

function mostrarErro(erro) {
  const mensagem = erro instanceof Error
    ? erro.message
    : 'Não foi possível conectar à API. Verifique se ela está em execução.';
  alert(mensagem);
}

function atualizarInterfaceUsuario() {
  const saudacao = document.getElementById('saudacao-usuario');
  const btnAuth = document.getElementById('btn-abrir-auth');
  const btnSair = document.getElementById('btn-sair');
  const btnPedidos = document.getElementById('btn-pedidos');

  if (usuarioLogado && usuarioLogado.nome) {
    saudacao.textContent = `Olá, ${usuarioLogado.nome.split(' ')[0]}`;
    saudacao.style.display = 'inline';
    btnAuth.style.display = 'none';
    btnSair.style.display = 'inline-flex';
    btnPedidos.style.display = 'inline-flex';
  } else {
    saudacao.style.display = 'none';
    btnAuth.style.display = 'inline-flex';
    btnSair.style.display = 'none';
    btnPedidos.style.display = 'none';
  }
}

// --- CARRINHO COMPLETO (ADICIONAR, ALTERAR, REMOVER, EXCLUIR) ---
async function adicionarAoCarrinho(id_produto) {
  if (!usuarioLogado) {
    alert('Faça login antes de adicionar itens ao carrinho!');
    abrirModal('modal-auth');
    return;
  }

  try {
    const dados = await lerResposta(await apiFetch(`${API_URL}/carrinho`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id_produto, quantidade: 1 })
    }));
    alert(dados.message);
    await carregarCarrinho();
  } catch (erro) {
    console.error('Erro ao adicionar item ao carrinho:', erro);
    mostrarErro(erro);
  }
}

async function carregarCarrinho() {
  if (!usuarioLogado) return;
  const itens = await lerResposta(await apiFetch(
    `${API_URL}/carrinho/${usuarioLogado.id_cliente}`
  ));
  if (!Array.isArray(itens)) throw new Error('A API retornou um carrinho inválido.');

  const lista = document.getElementById('lista-carrinho');
  const linhas = [];
  let somaTotalCentavos = 0;
  let qtdTotal = 0;

  // Monta os elementos visuais e calcula os totais exibidos no carrinho.
  for (const item of itens) {
    const quantidade = Number(item.quantidade);
    const precoCentavos = Math.round(Number(item.preco) * 100);
    somaTotalCentavos += precoCentavos * quantidade;
    qtdTotal += quantidade;

    const li = document.createElement('li');
    li.className = 'item-carrinho';

    const detalhes = document.createElement('div');
    const nome = document.createElement('strong');
    nome.textContent = item.nome_produto;
    const preco = document.createElement('small');
    preco.textContent = `R$ ${(precoCentavos / 100).toFixed(2).replace('.', ',')} cada`;
    detalhes.append(nome, document.createElement('br'), preco);

    const controles = document.createElement('div');
    controles.className = 'controles-qtd';
    const diminuir = document.createElement('button');
    diminuir.className = 'btn-qtd';
    diminuir.textContent = '-';
    diminuir.setAttribute('aria-label', 'Diminuir quantidade');
    diminuir.disabled = quantidade <= 1;
    diminuir.addEventListener('click', () => alterarQuantidade(item.id_carrinho, quantidade - 1));

    const valorQuantidade = document.createElement('span');
    valorQuantidade.textContent = quantidade;

    const aumentar = document.createElement('button');
    aumentar.className = 'btn-qtd';
    aumentar.textContent = '+';
    aumentar.setAttribute('aria-label', 'Aumentar quantidade');
    aumentar.addEventListener('click', () => alterarQuantidade(item.id_carrinho, quantidade + 1));

    const excluir = document.createElement('button');
    excluir.className = 'btn-excluir';
    excluir.textContent = 'Excluir';
    excluir.addEventListener('click', () => excluirItem(item.id_carrinho));

    controles.append(diminuir, valorQuantidade, aumentar, excluir);
    li.append(detalhes, controles);
    linhas.push(li);
  }

  lista.replaceChildren(...linhas);
  document.getElementById('contador-carrinho').textContent = qtdTotal;
  document.getElementById('valor-total').textContent =
    (somaTotalCentavos / 100).toFixed(2).replace('.', ',');
}

async function alterarQuantidade(id_carrinho, novaQtd) {
  try {
    await lerResposta(await apiFetch(`${API_URL}/carrinho/${id_carrinho}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ quantidade: novaQtd })
    }));
    await carregarCarrinho();
  } catch (erro) {
    mostrarErro(erro);
  }
}

async function excluirItem(id_carrinho) {
  try {
    await lerResposta(await apiFetch(`${API_URL}/carrinho/${id_carrinho}`, { method: 'DELETE' }));
    await carregarCarrinho();
  } catch (erro) {
    mostrarErro(erro);
  }
}

async function finalizarCompra() {
  if (!window.confirm('Registrar este pedido e reservar o estoque? O pagamento ficará pendente e poderá ser simulado depois. Nenhuma cobrança real será feita.')) {
    return;
  }

  try {
    await lerResposta(await apiFetch(`${API_URL}/carrinho/finalizar`, {
      method: 'POST'
    }));
    await carregarCarrinho();
    fecharModal('modal-carrinho');
    await carregarPedidos();
    abrirModal('modal-pedidos');
  } catch (erro) {
    mostrarErro(erro);
  }
}

function formatarMoeda(valor) {
  return `R$ ${Number(valor).toFixed(2).replace('.', ',')}`;
}

async function carregarPedidos() {
  const pedidos = await lerResposta(await apiFetch(`${API_URL}/pedido`));
  if (!Array.isArray(pedidos)) throw new Error('A API retornou uma lista de pedidos inválida.');

  const pendentes = pedidos.filter(pedido => pedido.status_pagamento === 'PENDENTE');
  const pagos = pedidos.filter(pedido => pedido.status_pagamento !== 'PENDENTE');
  const listaPendentes = document.getElementById('pedidos-pendentes');
  const listaPagos = document.getElementById('pedidos-pagos');
  listaPendentes.replaceChildren(...(pendentes.length
    ? pendentes.map(pedido => criarCartaoPedido(pedido, true))
    : [criarMensagemLista('Nenhum pedido aguardando pagamento.')]));
  listaPagos.replaceChildren(...(pagos.length
    ? pagos.map(pedido => criarCartaoPedido(pedido, false))
    : [criarMensagemLista('Os pedidos pagos aparecerão aqui.')]));
}

function criarMensagemLista(mensagem) {
  const vazio = document.createElement('p');
  vazio.textContent = mensagem;
  return vazio;
}

function criarCartaoPedido(pedido, permitirPagamento) {
    const cartao = document.createElement('article');
    cartao.className = 'pedido-card';

    const titulo = document.createElement('h3');
    titulo.textContent = `Pedido #${pedido.id_pedido}`;
    const pagamento = document.createElement('p');
    pagamento.textContent = pedido.status_pagamento === 'APROVADO_SIMULADO'
      ? 'Pagamento aprovado (simulação)'
      : 'Aguardando pagamento';
    const forma = document.createElement('p');
    forma.textContent = pedido.forma_pagamento === 'PIX_SIMULADO'
      ? 'Forma: Pix (simulação)'
      : pedido.forma_pagamento === 'CARTAO_SIMULADO'
        ? 'Forma: Cartão (simulação)'
        : 'Forma de pagamento não informada';
    const data = document.createElement('p');
    const dataPedido = new Date(pedido.data_pedido);
    data.textContent = `Data: ${Number.isNaN(dataPedido.getTime()) ? 'não informada' : dataPedido.toLocaleString('pt-BR')}`;
    const total = document.createElement('p');
    total.className = 'pedido-total';
    total.textContent = `Total: ${formatarMoeda(pedido.valor_total)}`;

    const itens = document.createElement('ul');
    itens.className = 'pedido-itens';
    for (const item of pedido.itens) {
      const linha = document.createElement('li');
      linha.textContent = `${item.nome_produto} — ${item.quantidade} × ${formatarMoeda(item.preco_unitario)} = ${formatarMoeda(item.subtotal)}`;
      itens.append(linha);
    }

    cartao.append(titulo, pagamento, forma, data, total, itens);

    if (permitirPagamento) {
      const rotulo = document.createElement('label');
      rotulo.className = 'rotulo-pagamento';
      rotulo.textContent = 'Forma de pagamento (simulação)';
      const seletor = document.createElement('select');
      seletor.className = 'forma-pagamento';
      const opcaoPix = document.createElement('option');
      opcaoPix.value = 'PIX_SIMULADO';
      opcaoPix.textContent = 'Pix (simulação)';
      const opcaoCartao = document.createElement('option');
      opcaoCartao.value = 'CARTAO_SIMULADO';
      opcaoCartao.textContent = 'Cartão (simulação)';
      seletor.append(opcaoPix, opcaoCartao);
      rotulo.append(seletor);

      const pagar = document.createElement('button');
      pagar.className = 'btn-adicionar';
      pagar.textContent = 'Pagar (simulação)';
      pagar.addEventListener('click', () => pagarPedido(pedido.id_pedido, seletor.value));
      cartao.append(rotulo, pagar);
    }

    return cartao;
}

async function pagarPedido(id_pedido, forma_pagamento) {
  const nomeForma = forma_pagamento === 'PIX_SIMULADO' ? 'Pix' : 'Cartão';
  if (!window.confirm(`Simular pagamento do pedido #${id_pedido} com ${nomeForma}? Nenhuma cobrança real será feita.`)) {
    return;
  }

  try {
    await lerResposta(await apiFetch(`${API_URL}/pedido/${id_pedido}/pagar`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ forma_pagamento })
    }));
    await carregarPedidos();
  } catch (erro) {
    mostrarErro(erro);
  }
}

async function abrirPedidos() {
  if (!usuarioLogado) {
    alert('Faça login para consultar seus pedidos.');
    abrirModal('modal-auth');
    return;
  }
  try {
    await carregarPedidos();
    abrirModal('modal-pedidos');
  } catch (erro) {
    mostrarErro(erro);
  }
}

function abrirCarrinho() {
  if (!usuarioLogado) {
    alert('Faça login para acessar seu carrinho!');
    abrirModal('modal-auth');
    return;
  }
  carregarCarrinho().catch(mostrarErro);
  abrirModal('modal-carrinho');
}

// --- FILTROS E BUSCA ---
function filtrarCategoria(categoria, botao) {
  categoriaAtual = categoria;
  document.querySelectorAll('.btn-cat').forEach(b => b.classList.remove('ativo'));
  botao.classList.add('ativo');
  aplicarFiltros();
}

function aplicarFiltros() {
  // O produto permanece visivel somente quando atende categoria e texto de busca.
  document.querySelectorAll('.card').forEach(card => {
    const correspondeCategoria =
      categoriaAtual === 'Todos' || card.dataset.categoria === categoriaAtual;
    const correspondeBusca = card.querySelector('h2').textContent
      .toLocaleLowerCase()
      .includes(termoBusca);
    card.style.display = correspondeCategoria && correspondeBusca ? 'flex' : 'none';
  });
}

document.getElementById('busca').addEventListener('input', function() {
  termoBusca = this.value.trim().toLocaleLowerCase();
  aplicarFiltros();
});

function abrirModal(id) { document.getElementById(id).style.display = 'flex'; }
function fecharModal(id) { document.getElementById(id).style.display = 'none'; }



const container = document.getElementById("lista-produtos");

async function carregarProdutos() {
  // Busca os produtos da API e cria dinamicamente os cards da vitrine.
  try {
    const produtos = await lerResposta(await apiFetch(`${API_URL}/produto`));
    if (!Array.isArray(produtos)) throw new Error('A API retornou uma lista de produtos inválida.');

    const cards = produtos.map(produto => {
      const card = document.createElement('article');
      card.className = 'card';
      card.dataset.categoria = produto.categoria || '';

      const titulo = document.createElement('h2');
      titulo.textContent = produto.nome_produto;

      const imagem = document.createElement('img');
      imagem.alt = produto.nome_produto || 'Produto';
      if (produto.caminho_imagem) imagem.src = produto.caminho_imagem;

      const categoria = document.createElement('p');
      categoria.textContent = `Categoria: ${produto.categoria || 'Sem categoria'}`;

      const preco = document.createElement('p');
      preco.className = 'preco';
      preco.textContent = `Preço: R$ ${Number(produto.preco).toFixed(2).replace('.', ',')}`;

      const botao = document.createElement('button');
      botao.className = 'btn-adicionar';
      botao.textContent = 'Adicionar ao carrinho';
      botao.addEventListener('click', () => adicionarAoCarrinho(produto.id_produto));

      card.append(titulo, imagem, categoria, preco, botao);
      return card;
    });

    container.replaceChildren(...cards);
    aplicarFiltros();
  } catch (erro) {
    console.error("Erro ao carregar produtos:", erro);
    const mensagem = document.createElement('p');
    mensagem.textContent = 'Não foi possível carregar os produtos. Tente novamente mais tarde.';
    container.replaceChildren(mensagem);
  }
}

carregarProdutos();