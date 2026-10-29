/* ============================================================
   PORTAL R2S HOSPEDAGEM — PRINCIPAL
   Amarra tudo: navegação, eventos, desenho da tela e a partida.
   ============================================================ */
'use strict';

const Estado = { dentro: false, carregando: true, erroGrave: null, ultimoErro: null };

/* ------------------------------------------------- navegação */

const TELAS = [
  { v: 'visao', r: 'Visão geral', i: 'grid', papeis: ['master', 'administrativo'] },
  { v: 'quadro', r: 'Quadro de leitos', i: 'cama', papeis: ['master', 'administrativo', 'operador'] },
  { v: 'limpeza', r: 'Limpeza', i: 'brilho', papeis: ['master', 'administrativo'] },
  { v: 'avarias', r: 'Avarias', i: 'alerta', papeis: ['master', 'administrativo', 'manutencao'] },
  { v: 'insumos', r: 'Insumos', i: 'caixa', papeis: ['master', 'administrativo'] },
  { v: 'medicao', r: 'Medição', i: 'arquivo', papeis: ['master', 'contratante'] },
  { v: 'registro', r: 'Registro', i: 'hist', papeis: ['master', 'administrativo'] },
  { v: 'cadastros', r: 'Cadastros', i: 'engrenagem', papeis: ['master', 'administrativo'] },
];

function telasPermitidas() {
  const p = Sessao.papel();
  return TELAS.filter((t) => t.papeis.includes(p));
}

function desenharNav() {
  const permitidas = telasPermitidas();
  const p = Sessao.perfil || {};
  const papel = PAPEIS.find((x) => x[0] === p.papel);
  const pend = Fila.pendentes();

  let h = '<div class="navb"><img src="' + IMG.logoBranco + '" alt="R2S Hospedagem"></div>'
    + '<ul class="navlist">';
  permitidas.forEach((t) => {
    let marca = '';
    if (t.v === 'limpeza') { const n = Dados.limpezasAbertas().length; if (n) marca = '<b class="navn">' + n + '</b>'; }
    if (t.v === 'avarias') { const n = Dados.avariasAbertas().length; if (n) marca = '<b class="navn' + (Dados.avariasAbertas().filter((a) => a.urgente).length ? ' vm' : '') + '">' + n + '</b>'; }
    if (t.v === 'insumos') { const n = Dados.t('pedidos_insumo').filter((x) => x.status === 'pendente').length; if (n) marca = '<b class="navn">' + n + '</b>'; }
    h += '<li><button data-a="tela" data-v="' + t.v + '" aria-current="' + (Tela.atual === t.v ? 'page' : 'false') + '">'
      + ic(t.i, 19) + '<span>' + esc(t.r) + '</span>' + marca + '</button></li>';
  });
  h += '</ul><div class="navfoot">';

  h += '<button class="navapp" data-a="tela" data-v="app">' + ic('fone', 18)
    + (Sessao.eCampo() ? 'Abrir o app da equipe' : 'Ver o app da equipe') + '</button>';
  if (pend) {
    h += '<button class="navfila" data-a="enviarfila">' + ic('nuvemOff', 16) + pend
      + ' esperando internet</button>';
  }
  h += '<div class="navuser"><button class="navu" data-a="menuperfil">'
    + av(p.nome || '?') + '<span><b>' + esc(p.apelido || p.nome || '') + '</b>'
    + '<small>' + esc(papel ? papel[1] : '') + '</small></span>' + ic('cima', 15, 'var(--ond2)') + '</button></div>'
    + '</div>';
  return h;
}

/* ---------------------------------------------- rede de segurança
   Em produção, um erro numa tela não pode apagar o portal inteiro.
   Cada tela se desenha dentro de uma rede: se ela cair, o resto
   continua de pé e a pessoa vê o que fazer.
   ---------------------------------------------------------------- */

function comRede(nome, montar) {
  try {
    return montar();
  } catch (e) {
    console.error('Portal R2S — a tela "' + nome + '" travou:', e);
    Estado.ultimoErro = { tela: nome, texto: (e && e.message) || String(e), em: new Date() };
    return telaTravada(nome, e);
  }
}

function telaTravada(nome, e) {
  return '<div class="wrap"><section class="card"><div class="cc"><div class="nada">'
    + ic('alerta', 34, 'var(--vm)', 1.4)
    + '<b>Essa tela travou</b>'
    + '<p>O resto do portal continua funcionando. Nada do que você gravou se perdeu.</p>'
    + '<p class="cap" style="margin-top:4px">Tela: ' + esc(nome) + '. Detalhe: '
    + esc((e && e.message) || 'desconhecido') + '</p>'
    + '<div style="display:flex;gap:9px;margin-top:10px;flex-wrap:wrap;justify-content:center">'
    + '<button class="b" data-a="tela" data-v="visao">Ir para a visão geral</button>'
    + '<button class="b pri" data-a="recarregarpagina">' + ic('sync', 16) + 'Recarregar o portal</button>'
    + '</div></div></div></section></div>';
}

/* --------------------------------------------------- desenho */

function desenharBase() {
  const raiz = $('#raiz');
  if (!raiz) return;

  if (Estado.erroGrave) {
    raiz.innerHTML = '<div class="porta"><div class="portac"><div class="portaf">'
      + '<div class="pok am">' + ic('alerta', 30, 'var(--vm)') + '</div>'
      + '<h1>Alguma coisa travou</h1><p class="portasub">' + esc(Estado.erroGrave) + '</p>'
      + '<button class="b pri lg" data-a="recarregarpagina">Recarregar o portal</button></div></div></div>';
    return;
  }

  if (Estado.carregando) {
    raiz.innerHTML = '<div class="porta"><div class="portac">'
      + '<img src="' + IMG.logoBranco + '" alt="R2S" class="portalogo">'
      + '<div class="carregando"><i></i><i></i><i></i></div>'
      + '<p class="portasub" style="text-align:center">Carregando…</p></div></div>';
    return;
  }

  if (!Estado.dentro) {
    raiz.innerHTML = Entrada.html();
    document.body.dataset.modo = 'porta';
    return;
  }

  /* O app do celular ocupa a tela inteira, sem menu lateral. */
  const soApp = Tela.atual === 'app' || Sessao.papel() === 'camareira'
    || (Sessao.papel() === 'operador' && Tela.ehCelular());
  document.body.dataset.modo = soApp ? 'app' : 'portal';
  /* Mede se o conteúdo cobriu mesmo a janela (ver Escala.aferir). */
  Escala.aferir();

  if (soApp) {
    /* Gestão no computador vê o app dentro de um celular: fica claro
       que é prévia, e dá para mostrar para o cliente na reunião. */
    const previa = !Tela.ehCelular() && telasPermitidas().length;
    const corpo = comRede('app da equipe', telaApp);

    if (previa) {
      document.body.dataset.modo = 'previa';
      raiz.innerHTML = '<div class="previa">'
        + '<header class="previah">'
        + '<button class="b" data-a="tela" data-v="' + telasPermitidas()[0].v + '">'
        + ic('volta', 17) + 'Voltar ao portal</button>'
        + '<div><b>Prévia do app da equipe</b>'
        + '<small>É assim que a limpeza e o operador de campo veem no celular. '
        + 'O que você fizer aqui vale de verdade.</small></div>'
        + '<div class="seg">'
        + [['operador', 'Operador de campo'], ['camareira', 'Equipe de limpeza']].map(([v, r]) =>
          '<button data-a="previapapel" data-v="' + v + '" aria-selected="'
          + (papelDoApp() === v) + '">' + esc(r) + '</button>').join('')
        + '</div>'
        + '</header>'
        + '<div class="fone"><div class="fonetela">' + corpo + '</div></div>'
        + '</div>';
      return;
    }

    raiz.innerHTML = corpo
      + (telasPermitidas().length ? '<button class="voltaportal" data-a="tela" data-v="'
        + telasPermitidas()[0].v + '">' + ic('monitor', 16) + 'Portal</button>' : '');
    return;
  }

  const telas = {
    visao: telaVisao, quadro: telaQuadro, limpeza: telaLimpeza, avarias: telaAvarias,
    insumos: telaInsumos, medicao: telaMedicao, registro: telaRegistro, cadastros: telaCadastros,
  };
  const permitidas = telasPermitidas().map((t) => t.v);
  if (!permitidas.includes(Tela.atual)) Tela.atual = permitidas[0] || 'visao';

  const principal = $('#principal');
  const topo = principal ? principal.scrollTop : 0;
  const mesma = desenhar.ultima === Tela.atual;

  raiz.innerHTML = '<nav class="nav" id="nav" aria-label="Menu">' + comRede('menu', desenharNav) + '</nav>'
    + '<main class="main" id="principal">'
    + comRede(Tela.atual, telas[Tela.atual] || telaVisao) + '</main>';

  const novo = $('#principal');
  if (novo && mesma) novo.scrollTop = topo;
  desenhar.ultima = Tela.atual;
}

async function recarregar() {
  try {
    await Dados.carregar();
    desenhar();
  } catch (e) { /* mantém o que já estava na tela */ }
}

/* ======================================================== ações */

const ACOES = {
  /* ------- entrada ------- */
  modo: (v) => { Entrada.modo = v; Entrada.erro = null; Entrada.ocupado = false; },
  recarregarperfil: async () => {
    Estado.carregando = true; desenhar();
    await iniciarSessao();
    return false;
  },
  recarregarpagina: () => { location.reload(); return false; },
  regfiltro: (v) => { Tela.regFiltro = v; },

  /* ------- navegação ------- */
  tela: (v) => {
    Tela.atual = v;
    Tela.busca = '';
    if (v === 'app') {
      App.aba = 'inicio'; App.limpeza = null; App.passo = 0;
      /* na prévia, a gestão começa vendo o app da limpeza, que é o
         que a maioria da equipe usa */
      if (!Tela.ehCelular() && Sessao.eGestao() && !Tela.previaPapel) Tela.previaPapel = 'camareira';
    } else {
      Tela.previaPapel = null;
    }
  },
  unidade: (v) => { Tela.unidade = v; },
  irquadro: (v) => { Tela.unidade = v; Tela.atual = 'quadro'; },
  cadastro: (v) => { Tela.cadastro = v; Tela.busca = ''; },
  cadastroir: (v) => { Tela.atual = 'cadastros'; Tela.cadastro = v; Tela.busca = ''; },
  abrirunidade: (v) => { Tela.unidadeAberta = Tela.unidadeAberta === v ? null : v; },
  quinzena: (v) => { Tela.quinzena = Number(v); },
  mes: (v) => {
    const hj = new Date();
    let ano = Tela.ano || hj.getFullYear();
    let mes = (Tela.mes || hj.getMonth() + 1) + Number(v);
    if (mes < 1) { mes = 12; ano--; }
    if (mes > 12) { mes = 1; ano++; }
    Tela.ano = ano; Tela.mes = mes;
  },

  /* ------- janelas ------- */
  fecharjanela: () => { Janela.fechar(); return false; },
  fecharaviso: () => { const e = $('#aviso'); if (e) e.hidden = true; return false; },
  confirmou: () => {
    const fn = Janela.aoConfirmar;
    Janela.aoConfirmar = null;
    Janela.fechar();
    if (fn) fn();
    return false;
  },
  imprimir: () => { window.print(); return false; },

  /* ------- cadastros ------- */
  novo: (v) => { Form.abrir(v, null); return false; },
  editar: (v) => {
    const [tabela, id] = v.split(':');
    Form.abrir(tabela, Dados.um(tabela, id));
    return false;
  },
  novofilho: (v) => {
    const [tabela, campo, id] = v.split(':');
    const inicial = {};
    inicial[campo] = id;
    /* sugere o próximo número livre */
    if (tabela === 'quartos') inicial.numero = Dados.quartosDo(id).length + 1;
    if (tabela === 'leitos') { inicial.numero = Dados.leitosDo(id).length + 1; inicial.situacao = 'livre'; }
    Form.abrir(tabela, inicial);
    return false;
  },
  desativar: (v) => {
    const [tabela, id] = v.split(':');
    const r = Dados.um(tabela, id);
    const m = MODELO[tabela];
    confirmar('Desativar ' + m.titulo.toLowerCase() + '?',
      'O registro some das listas mas o histórico fica guardado. Dá para reativar depois.',
      'Desativar', async () => {
        try {
          await Dados.desativar(tabela, id);
          Dados.registrar('Desativou ' + m.titulo.toLowerCase() + ': ' + (r.nome || r.codigo || r.numero || ''),
            { entidade: tabela, entidade_id: id });
          avisar('Desativado', '', 'ok');
          desenhar();
        } catch (e) { avisar('Não consegui', e.mensagem, 'erro'); }
      }, true);
    return false;
  },
  reativar: async (v) => {
    const [tabela, id] = v.split(':');
    try { await Dados.reativar(tabela, id); avisar('Reativado', '', 'ok'); } catch (e) { avisar('Não consegui', e.mensagem, 'erro'); }
  },
  salvarform: () => { Form.salvar(); return false; },
  dia: (v) => {
    const [campo, i] = v.split(':');
    const botoes = $$('[data-campo="' + campo + '"] .fdia');
    const b = botoes[Number(i)];
    if (b) b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') === 'true' ? 'false' : 'true');
    return false;
  },
  montar: (v) => { janelaMontar(v); return false; },
  criaracesso: () => { janelaCriarAcesso(); return false; },
  salvaracesso: () => { salvarAcesso(); return false; },
  definirsenha: (v) => { janelaDefinirSenha(v); return false; },
  salvarsenhade: (v) => { salvarSenhaDe(v); return false; },
  copiarcredencial: (v) => {
    const [u, se] = v.split('\u0001');
    const texto = 'Portal R2S\nEndereço: ' + location.origin + location.pathname
      + '\nUsuário: ' + u + '\nSenha: ' + se;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(texto)
        .then(() => avisar('Copiado', 'Cole onde quiser para entregar.', 'ok'))
        .catch(() => avisar('Não consegui copiar', 'Anote da tela mesmo.', 'atencao'));
    } else {
      avisar('Não consegui copiar', 'Anote da tela mesmo.', 'atencao');
    }
    return false;
  },
  montarsalvar: (v) => { montarSalvar(v); return false; },

  /* ------- operação ------- */
  leito: (v) => { janelaLeito(v); return false; },
  janelaentrada: (v) => { janelaEntrada(v); return false; },
  salvarentrada: (v) => { salvarEntrada(v); return false; },
  janelasaida: (v) => { janelaSaida(v); return false; },
  salvarsaida: (v) => { salvarSaida(v); return false; },
  situacao: (v) => { const [id, s] = v.split(':'); mudarSituacao(id, s); return false; },
  bloquear: (v) => { janelaBloquear(v); return false; },
  confirmarbloqueio: (v) => {
    const motivo = ($('#bl_motivo').value || '').trim();
    if (!motivo) { avisar('Falta o motivo', 'Diga por que o leito está bloqueado.', 'atencao'); return false; }
    mudarSituacao(v, 'bloqueado', motivo);
    return false;
  },

  /* ------- limpeza ------- */
  novalimpeza: () => { janelaNovaLimpeza(); return false; },
  salvarlimpeza: () => { salvarNovaLimpeza(); return false; },
  verlimpeza: (v) => { janelaLimpeza(v); return false; },
  cancelarlimpeza: (v) => {
    confirmar('Cancelar a limpeza?', 'Ela sai da lista da equipe.', 'Cancelar limpeza', async () => {
      try {
        await Dados.atualizar('limpezas', v, { status: 'cancelada' });
        avisar('Limpeza cancelada', '', 'ok'); desenhar();
      } catch (e) { avisar('Não consegui', e.mensagem, 'erro'); }
    }, true);
    return false;
  },

  /* ------- avarias ------- */
  janelaavaria: (v) => { janelaAvaria(v || null); return false; },
  salvaravaria: (v) => { salvarAvaria(v || null); return false; },
  veravaria: (v) => { janelaVerAvaria(v); return false; },
  urgir: (v) => { aplicarUrgencia(v); return false; },
  resolveravaria: (v) => { janelaResolver(v); return false; },
  confirmarresolver: (v) => { confirmarResolver(v); return false; },

  /* ------- insumos ------- */
  pedido: (v) => { const [id, st] = v.split(':'); moverPedido(id, st); return false; },
  ajustarestoque: () => { janelaAjustarEstoque(); return false; },
  salvarestoque: () => { salvarEstoque(); return false; },

  /* ------- medição ------- */
  boletim: (v) => { const [e, de, ate] = v.split(':'); janelaBoletim(e, de, ate); return false; },

  /* ------- app da equipe ------- */
  previapapel: (v) => { Tela.previaPapel = v; App.aba = 'inicio'; App.limpeza = null; App.passo = 0; },
  aba: (v) => {
    if (v.includes(':')) { const p = v.split(':'); App.aba = p[1]; } else App.aba = v;
    App.limpeza = null;
  },
  abrirlimpeza: (v) => {
    App.limpeza = v;
    const l = Dados.um('limpezas', v);
    App.passo = l && l.iniciada_em ? (l.selfie_epi_url ? 2 : 1) : 0;
  },
  fecharlimpeza: () => { App.limpeza = null; App.passo = 0; },
  passo: (v) => { App.passo = Number(v); },
  chegada: () => { appChegada(); return false; },
  tirarfoto: (v) => {
    const i = v.indexOf(':');
    pedirFoto(v.slice(0, i), v.slice(i + 1));
    return false;
  },
  item: () => false,  /* tratado no evento change */
  appavaria: () => { appJanelaAvaria(); return false; },
  fotoavaria: () => { fotoDaAvaria(); return false; },
  salvarappavaria: () => { salvarAppAvaria(); return false; },
  finalizar: () => { finalizarLimpeza(); return false; },
  appentrada: (v) => { janelaEntrada(v); return false; },
  appsaida: (v) => { janelaSaida(v); return false; },
  qtd: (v) => {
    const [id, d] = v.split(':');
    const atual = App.pedido[id] || 0;
    const novo = Math.max(0, Math.min(99, atual + Number(d)));
    if (novo) App.pedido[id] = novo; else delete App.pedido[id];
  },
  enviarpedido: () => { enviarPedido(); return false; },
  enviarfila: async () => {
    avisar('Enviando', 'Mandando o que estava guardado…', 'ok');
    const r = await Fila.enviar();
    if (r.enviados) { await recarregar(); avisar('Pronto', r.enviados + ' registro(s) enviado(s).', 'ok'); }
    else if (r.restam) avisar('Ainda sem internet', r.restam + ' registro(s) continuam guardados.', 'atencao');
    else avisar('Nada para enviar', '', 'ok');
    return false;
  },

  /* ------- perfil ------- */
  menuperfil: () => {
    const p = Sessao.perfil;
    const papel = PAPEIS.find((x) => x[0] === p.papel);
    Janela.abrir('Meu perfil',
      '<div class="who" style="margin-bottom:16px">' + av(p.nome, 'lg')
      + '<div><b style="font-size:17px">' + esc(p.nome) + '</b>'
      + '<small>' + esc(papel ? papel[1] : p.papel) + '</small></div></div>'
      + '<dl class="lpd">'
      + '<div><dt>Entra com</dt><dd>' + esc(comoEntra(p.email)) + '</dd></div>'
      + '<div><dt>Unidade</dt><dd>' + esc(p.unidade_padrao_id ? Dados.nomeDe('unidades', p.unidade_padrao_id) : 'todas') + '</dd></div>'
      + '<div><dt>Vê valores</dt><dd>' + (Sessao.veValores() ? 'sim' : 'não') + '</dd></div>'
      + (p.hora_inicio ? '<div><dt>Horário do app</dt><dd>' + esc(Sessao.janela()) + '</dd></div>' : '')
      + '<div><dt>Dados carregados</dt><dd>' + esc(Dados.carregadoEm ? horaBR(Dados.carregadoEm.toISOString()) : '—') + '</dd></div>'
      + '</dl>'
      + '<div class="escala"><span>Tamanho da tela'
      + '<small>Vale só neste computador, e fica guardado</small></span>'
      + '<div class="seg">' + Escala.opcoes.map((x) =>
        '<button data-a="escala" data-v="' + x + '" aria-selected="' + (Escala.ler() === x) + '">'
        + x + '%</button>').join('') + '</div></div>',
      '<button class="b" data-a="trocarsenha">' + ic('cadeado', 16) + 'Trocar senha</button>'
      + '<button class="b" data-a="atualizar">' + ic('sync', 16) + 'Atualizar dados</button>'
      + '<button class="b per" data-a="sair">' + ic('sair', 16) + 'Sair</button>', 520);
    return false;
  },
  escala: (v) => {
    Escala.aplicar(Number(v));
    ACOES.menuperfil();
    return false;
  },
  trocarsenha: () => {
    Janela.abrir('Trocar minha senha',
      '<form id="form"><div class="fgrid">'
      + '<div class="fcampo largo"><label for="ts_nova">Senha nova</label>'
      + '<input id="ts_nova" type="password" autocomplete="new-password" minlength="6"></div>'
      + '<div class="fcampo largo"><label for="ts_rep">Repita</label>'
      + '<input id="ts_rep" type="password" autocomplete="new-password"></div></div></form>'
      + '<p class="cap">Pelo menos 6 caracteres.</p>',
      '<button class="b" data-a="fecharjanela">Cancelar</button>'
      + '<button class="b pri" data-a="salvarsenha">Trocar</button>', 460);
    return false;
  },
  salvarsenha: async () => {
    const nova = $('#ts_nova').value;
    if (nova.length < 6) { avisar('Senha curta', 'Use pelo menos 6 caracteres.', 'atencao'); return false; }
    if (nova !== $('#ts_rep').value) { avisar('Não confere', 'As duas senhas estão diferentes.', 'atencao'); return false; }
    try {
      await Sessao.trocarSenha(nova);
      Janela.fechar();
      avisar('Senha trocada', 'Use a nova da próxima vez que entrar.', 'ok');
    } catch (e) { avisar('Não consegui trocar', e.mensagem, 'erro'); }
    return false;
  },
  atualizar: async () => {
    Janela.fechar();
    avisar('Atualizando', '', 'ok');
    await recarregar();
    avisar('Dados atualizados', '', 'ok');
    return false;
  },
  sair: () => { sairDoSistema(); return false; },
};

/* ======================================================== eventos */

document.addEventListener('click', (ev) => {
  const el = ev.target.closest('[data-a]');
  if (!el) {
    /* clique fora da janela fecha */
    if (ev.target.id === 'janela' && Janela.aberta()) { Janela.fechar(); }
    return;
  }
  if (el.tagName === 'INPUT' && el.type === 'checkbox') return;  /* vai pelo change */
  const fn = ACOES[el.dataset.a];
  if (!fn) return;
  ev.preventDefault();
  const r = fn(el.dataset.v);
  if (r !== false && !(r && typeof r.then === 'function')) desenhar();
  else if (r && typeof r.then === 'function') r.then((x) => { if (x !== false) desenhar(); });
});

document.addEventListener('change', (ev) => {
  const el = ev.target;
  if (el.dataset && el.dataset.a === 'item') {
    marcarItem(el.dataset.v, el.checked);
    return;
  }
  if (el.id && el.id.startsWith('f_') && el.dataset.tipo === 'cor') {
    const span = el.parentElement.querySelector('.fcorv');
    if (span) span.textContent = el.value;
  }
});

document.addEventListener('input', (ev) => {
  const el = ev.target;
  if (el.dataset && el.dataset.i === 'busca') {
    Tela.busca = el.value;
    const corpo = $('.cadcorpo');
    if (corpo) {
      const pos = el.selectionStart;
      corpo.innerHTML = listaCadastro(Tela.cadastro);
      const novo = $('[data-i="busca"]');
      if (novo) { novo.focus(); try { novo.setSelectionRange(pos, pos); } catch (e) { /* nada */ } }
    }
    return;
  }
  if (el.dataset && el.dataset.i === 'regbusca') {
    Tela.regBusca = el.value;
    const alvo = $('.reg') ? $('.reg').parentElement : $('.card');
    if (alvo && typeof registroLista === 'function') {
      const pos = el.selectionStart;
      alvo.innerHTML = registroLista();
      const novo = $('[data-i="regbusca"]');
      if (novo) { novo.focus(); try { novo.setSelectionRange(pos, pos); } catch (e) { /* nada */ } }
    }
    return;
  }
  if (el.dataset && el.dataset.tipo) mascarar(el);
  if (el.id === 'm_quartos' || el.id === 'm_leitos') previaMontar();
  if (el.id === 'ca_usuario') {
    const limpo = limpaUsuario(el.value);
    if (el.value !== limpo) {
      const pos = el.selectionStart - (el.value.length - limpo.length);
      el.value = limpo;
      try { el.setSelectionRange(pos, pos); } catch (e) { /* nada */ }
    }
    const previa = $('#ca_previa');
    if (previa) {
      previa.textContent = limpo.length >= 3
        ? 'Ela vai digitar: ' + limpo
        : 'Só letras, números, ponto e traço. É isto que ela digita para entrar.';
    }
  }
});

document.addEventListener('submit', (ev) => {
  ev.preventDefault();
  const f = ev.target;
  if (f.id === 'formentrar') Entrada.fazerLogin();
  else if (f.id === 'formcriar') Entrada.fazerCriarConta();
  else if (f.id === 'formrec') Entrada.fazerRecuperar();
  else if (f.id === 'formnova') Entrada.fazerNovaSenha();
});

document.addEventListener('keydown', (ev) => {
  if (ev.key === 'Escape' && Janela.aberta()) { Janela.fechar(); }
});

window.addEventListener('resize', () => {
  clearTimeout(window._rt);
  window._rt = setTimeout(() => {
    if (Estado.dentro) desenhar();
    Escala.aferir(true);
  }, 200);
});

/* Nada de erro em silêncio: o que falhar, a pessoa fica sabendo. */
window.addEventListener('error', (ev) => {
  console.error('Portal R2S:', ev.error || ev.message);
  if (Estado.dentro && typeof avisar === 'function') {
    avisar('Alguma coisa não funcionou', 'Se repetir, recarregue o portal.', 'atencao');
  }
});

window.addEventListener('unhandledrejection', (ev) => {
  const e = ev.reason;
  console.error('Portal R2S, promessa solta:', e);
  if (!Estado.dentro || typeof avisar !== 'function') return;
  if (e && e.codigo === 'semRede') {
    avisar('Sem internet', 'O que você registrar fica guardado e sobe quando a conexão voltar.', 'atencao');
  } else if (e && e.codigo === 'semSessao') {
    avisar('A sua sessão expirou', 'Entre de novo.', 'atencao');
  } else {
    avisar('Alguma coisa não funcionou', (e && (e.mensagem || e.message)) || 'Tente de novo.', 'erro');
  }
});

/* ======================================================== partida */

async function partir() {
  if (!Banco.configurado()) {
    Estado.carregando = false;
    desenhar();
    return;
  }

  /* Veio de um link de e-mail? Então a sessão está no endereço. */
  const volta = lerVoltaDeEmail();
  if (volta) {
    if (volta.erro) {
      Estado.carregando = false;
      Entrada.modo = 'entrar';
      Entrada.erro = volta.erro;
      desenhar();
      return;
    }
    try {
      Sessao.guardar(volta.sessao);
      await Sessao.carregarUsuario();
      Entrada.email = Sessao.atual.user.email || '';
      if (volta.tipo === 'recovery') {
        Estado.carregando = false;
        Entrada.modo = 'novaSenha';
        desenhar();
        return;
      }
      await iniciarSessao();
      return;
    } catch (e) {
      Sessao.limpar();
      Estado.carregando = false;
      Entrada.modo = 'entrar';
      Entrada.erro = e.mensagem || 'Este link não vale mais. Peça outro.';
      desenhar();
      return;
    }
  }

  Sessao.retomar();
  if (!Sessao.atual) {
    Estado.carregando = false;
    desenhar();
    return;
  }
  if (Sessao.expirando()) {
    const ok = await Sessao.renovar();
    if (!ok) {
      Sessao.limpar();
      Estado.carregando = false;
      desenhar();
      return;
    }
  }
  await iniciarSessao();
}

/* Se até o desenho principal cair, ainda assim há o que ver. */
function desenhar() {
  try {
    desenharBase();
  } catch (e) {
    console.error('Portal R2S — o desenho principal travou:', e);
    const raiz = $('#raiz');
    if (raiz) raiz.innerHTML = telaTravada('portal', e);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  Escala.aplicar();
  desenhar();
  partir().catch((e) => {
    Estado.carregando = false;
    Estado.erroGrave = e.mensagem || 'Não consegui iniciar o portal.';
    desenhar();
  });

  /* Mantém a sessão viva enquanto a pessoa trabalha. */
  setInterval(() => {
    if (Estado.dentro && Sessao.expirando()) Sessao.renovar();
  }, 60000);

  /* Tenta esvaziar a fila de tempos em tempos. */
  setInterval(() => {
    if (Estado.dentro && navigator.onLine && Fila.pendentes()) Fila.enviar();
  }, 45000);

  if ('serviceWorker' in navigator) {
    /* Quando uma versão nova do portal assume, quem está com a
       página aberta precisa saber. Se a pessoa não está no meio de
       nada, recarrega sozinho; se está (limpeza em andamento, uma
       janela aberta, registro esperando internet), apenas avisa —
       ninguém perde foto tirada por causa de atualização.        */
    const jaTinhaVersao = !!navigator.serviceWorker.controller;
    let jaTrocou = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!jaTinhaVersao || jaTrocou) return;
      jaTrocou = true;
      const ocupado = (typeof App !== 'undefined' && App.limpeza)
        || (typeof Janela !== 'undefined' && Janela.aberta())
        || (typeof Fila !== 'undefined' && Fila.pendentes());
      if (ocupado) {
        if (typeof avisar === 'function') {
          avisar('Tem uma versão nova do portal',
            'Termine o que está fazendo e recarregue a página para pegar.', 'atencao');
        }
        return;
      }
      location.reload();
    });
    navigator.serviceWorker.register('sw.js').catch(() => { /* segue sem cache */ });
  }
});
