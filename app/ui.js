/* ============================================================
   PORTAL R2S HOSPEDAGEM — PEÇAS DA INTERFACE
   Ícones, cartões, avisos, janelas e o formulário que se monta
   sozinho a partir do modelo dos cadastros.
   ============================================================ */
'use strict';

const ICO = {
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  cama: '<path d="M2 20v-8a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v8"/><path d="M4 10V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v4"/><path d="M2 17h20"/><path d="M12 4v6"/>',
  cal: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  prancheta: '<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M12 11h4M12 16h4M8 11h.01M8 16h.01"/>',
  pranchetaok: '<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="m9 14 2 2 4-4"/>',
  brilho: '<path d="M11 3l1.8 4.9L17.7 9.7l-4.9 1.8L11 16.4l-1.8-4.9L4.3 9.7l4.9-1.8z"/><path d="M18.5 14l.9 2.3 2.3.9-2.3.9-.9 2.3-.9-2.3-2.3-.9 2.3-.9z"/>',
  alerta: '<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/>',
  hist: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/>',
  banco: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14c0 1.7 4 3 9 3s9-1.3 9-3V5"/><path d="M3 12c0 1.7 4 3 9 3s9-1.3 9-3"/>',
  fone: '<rect x="5" y="2" width="14" height="20" rx="2.5"/><path d="M12 18h.01"/>',
  monitor: '<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/>',
  baixo: '<path d="m6 9 6 6 6-6"/>', cima: '<path d="m18 15-6-6-6 6"/>',
  dir: '<path d="m9 18 6-6-6-6"/>', esq: '<path d="m15 18-6-6 6-6"/>',
  volta: '<path d="M19 12H5"/><path d="m12 19-7-7 7-7"/>',
  ok: '<path d="M20 6 9 17l-5-5"/>', x: '<path d="M18 6 6 18M6 6l12 12"/>',
  mais: '<path d="M12 5v14M5 12h14"/>', menos: '<path d="M5 12h14"/>',
  camera: '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3z"/><circle cx="12" cy="13" r="3.5"/>',
  pino: '<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0z"/><circle cx="12" cy="10" r="3"/>',
  relogio: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  entrar: '<path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><path d="m10 17 5-5-5-5"/><path d="M15 12H3"/>',
  sair: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>',
  pessoas: '<circle cx="9" cy="8" r="4"/><path d="M2 21a7 7 0 0 1 14 0"/><path d="M16 4a4 4 0 0 1 0 8"/><path d="M22 21a7 7 0 0 0-4-6.3"/>',
  pessoa: '<circle cx="12" cy="8" r="4"/><path d="M5 21a7 7 0 0 1 14 0"/>',
  baixar: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>',
  enviar: '<path d="m22 2-7 20-4-9-9-4z"/><path d="M22 2 11 13"/>',
  arquivo: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M16 13H8M16 17H8M10 9H8"/>',
  contrato: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M8 17c1-2 3-2 4 0s3 2 4 0"/><path d="M9 12h6"/>',
  escudo: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>',
  sino: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.9 1.9 0 0 0 3.4 0"/>',
  predio: '<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M9 22v-4h6v4M8 6h.01M12 6h.01M16 6h.01M8 10h.01M12 10h.01M16 10h.01M8 14h.01M12 14h.01M16 14h.01"/>',
  porta: '<path d="M3 21h18"/><path d="M5 21V4a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v17"/><path d="M15 12h.01"/>',
  casa: '<path d="m3 10 9-7 9 7v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 22V12h6v10"/>',
  sync: '<path d="M21 12a9 9 0 0 1-15.5 6.3L3 16"/><path d="M3 12a9 9 0 0 1 15.5-6.3L21 8"/><path d="M21 3v5h-5M3 21v-5h5"/>',
  filtro: '<path d="M22 3H2l8 9.5V19l4 2v-8.5z"/>',
  editar: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  lupa: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
  cadeado: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  caixa: '<path d="m21 8-9-5-9 5v8l9 5 9-5z"/><path d="m3 8 9 5 9-5M12 13v9"/>',
  etiqueta: '<path d="M20.6 13.4 12 22l-9-9V3h10z"/><circle cx="7.5" cy="7.5" r="1.5"/>',
  relogioOff: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/><path d="m4 4 16 16"/>',
  nuvemOff: '<path d="M5 18a4 4 0 0 1 .7-7.9"/><path d="M8 7a6 6 0 0 1 10.6 3.6A3.7 3.7 0 0 1 19 18H9"/><path d="m3 3 18 18"/>',
  engrenagem: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1A1.6 1.6 0 0 0 9 19.4a1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1A1.6 1.6 0 0 0 4.6 9a1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3H9a1.6 1.6 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8V9a1.6 1.6 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1z"/>',
};

function ic(n, s, c, w) {
  return '<svg width="' + (s || 18) + '" height="' + (s || 18) + '" viewBox="0 0 24 24" fill="none" stroke="'
    + (c || 'currentColor') + '" stroke-width="' + (w || 2) + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
    + (ICO[n] || '') + '</svg>';
}

/* --------------------------------------------- peças soltas */

function iniciais(nome) {
  const p = String(nome || '?').trim().split(/\s+/);
  return ((p[0] || '?')[0] + (p.length > 1 ? p[p.length - 1][0] : '')).toUpperCase();
}
const CORES_AV = ['#1F4F99', '#0F6B45', '#8A4B00', '#6B2E86', '#A1231F', '#2D6A6A'];
function corDoNome(nome) {
  let s = 0;
  String(nome || '').split('').forEach((c) => { s += c.charCodeAt(0); });
  return CORES_AV[s % CORES_AV.length];
}
function av(nome, cls) {
  return '<span class="av ' + (cls || '') + '" style="background:' + corDoNome(nome) + ';color:#fff">'
    + esc(iniciais(nome)) + '</span>';
}
function chip(txt, k, semPonto) {
  return '<span class="chip ' + (k || '') + '">' + (semPonto ? '' : '<i></i>') + esc(txt) + '</span>';
}
function placa(u, sm) {
  if (!u) return '';
  return '<div class="placa' + (sm ? ' sm' : '') + '"><div><div class="l1"><b>' + esc(u.cidade) + '</b>'
    + '<span class="uf">' + esc(u.uf) + '</span></div><small>' + esc(u.nome) + '</small></div></div>';
}
function barra(pct, c) {
  return '<div class="bar"><i style="width:' + Math.max(0, Math.min(100, pct || 0)).toFixed(1)
    + '%;background:' + (c || 'var(--asf)') + '"></i></div>';
}
function trava() {
  return '<span class="semvalor" title="Só o perfil master vê valores">' + ic('cadeado', 13) + '</span>';
}
function valor(v) { return Sessao.veValores() ? brl(v) : trava(); }

/* Cartão de estado vazio: diz o que fazer, não só que está vazio. */
function vazio(titulo, texto, acao) {
  return '<div class="nada">' + ic('caixa', 34, 'var(--ond2)', 1.4)
    + '<b>' + esc(titulo) + '</b><p>' + esc(texto) + '</p>'
    + (acao ? '<button class="b pri" data-a="' + acao.a + '"' + (acao.v ? ' data-v="' + esc(acao.v) + '"' : '') + '>'
      + ic('mais', 17) + esc(acao.r) + '</button>' : '') + '</div>';
}

function cabecalho(titulo, sub, botoes) {
  return '<header class="ph"><div><h1>' + esc(titulo) + '</h1>'
    + (sub ? '<p>' + esc(sub) + '</p>' : '') + '</div>'
    + (botoes ? '<div class="phb">' + botoes + '</div>' : '') + '</header>';
}

/* ------------------------------------------------- avisos */

let avisoTimer = null;
function avisar(titulo, texto, tipo) {
  const el = $('#aviso');
  if (!el) return;
  el.className = 'aviso ' + (tipo || 'ok');
  el.innerHTML = '<span class="ai">' + ic(tipo === 'erro' ? 'alerta' : tipo === 'atencao' ? 'alerta' : 'ok', 19) + '</span>'
    + '<div><b>' + esc(titulo) + '</b>' + (texto ? '<p>' + esc(texto) + '</p>' : '') + '</div>'
    + '<button class="ax" data-a="fecharaviso" aria-label="Fechar">' + ic('x', 16) + '</button>';
  el.hidden = false;
  clearTimeout(avisoTimer);
  avisoTimer = setTimeout(() => { el.hidden = true; }, tipo === 'erro' ? 9000 : 5000);
}

/* ------------------------------------------------- janelas */

const Janela = {
  conteudo: null,
  aberta() { return !!this.conteudo; },
  abrir(titulo, corpo, rodape, largura) {
    this.conteudo = { titulo: titulo, corpo: corpo, rodape: rodape, largura: largura };
    desenharJanela();
  },
  fechar() { this.conteudo = null; desenharJanela(); },
  html() {
    const j = this.conteudo;
    if (!j) return '';
    return '<div class="jbox" style="max-width:' + (j.largura || 620) + 'px" role="dialog" aria-modal="true" data-stop>'
      + '<header class="jh"><h2>' + esc(j.titulo) + '</h2>'
      + '<button class="jx" data-a="fecharjanela" aria-label="Fechar">' + ic('x', 19) + '</button></header>'
      + '<div class="jc">' + j.corpo + '</div>'
      + (j.rodape ? '<footer class="jf">' + j.rodape + '</footer>' : '') + '</div>';
  },
};
function desenharJanela() {
  const el = $('#janela');
  if (!el) return;
  el.innerHTML = Janela.html();
  el.hidden = !Janela.aberta();
  document.body.style.overflow = Janela.aberta() ? 'hidden' : '';
  if (Janela.aberta()) {
    const primeiro = el.querySelector('input,select,textarea,button');
    if (primeiro) setTimeout(() => primeiro.focus(), 40);
  }
}

/* Confirmação: nada destrutivo acontece sem uma pergunta clara. */
function confirmar(titulo, texto, rotuloOk, aoConfirmar, perigo) {
  Janela.abrir(titulo,
    '<p class="lead" style="margin:0">' + esc(texto) + '</p>',
    '<button class="b" data-a="fecharjanela">Cancelar</button>'
    + '<button class="b ' + (perigo ? 'per' : 'pri') + '" data-a="confirmou">' + esc(rotuloOk) + '</button>');
  Janela.aoConfirmar = aoConfirmar;
}

/* =========================================================
   FORMULÁRIO QUE SE MONTA SOZINHO
   Recebe a tabela e o registro; devolve o HTML com todos os
   campos daquele cadastro, na ordem do modelo.
   ========================================================= */

const Form = {
  tabela: null, registro: null, erros: {},

  abrir(tabela, registro, aoSalvar) {
    const m = MODELO[tabela];
    if (!m) return;
    this.tabela = tabela;
    /* Registro novo começa pelos valores padrão do modelo e só
       então recebe o que veio pronto. Sem isso, um formulário
       aberto já com um campo preenchido nascia desativado.      */
    this.registro = registro && registro.id
      ? Object.assign({}, registro)
      : Object.assign(this.novo(tabela), registro || {});
    this.erros = {};
    this.aoSalvar = aoSalvar;
    const edicao = !!(registro && registro.id);
    Janela.abrir(
      (edicao ? 'Editar ' : 'Novo ') + m.titulo.toLowerCase(),
      '<form id="form" autocomplete="off">' + this.html() + '</form>',
      '<button class="b" data-a="fecharjanela">Cancelar</button>'
      + '<button class="b pri" data-a="salvarform">' + ic('ok', 17) + (edicao ? 'Salvar alterações' : 'Cadastrar') + '</button>',
      760
    );
  },

  novo(tabela) {
    const r = {};
    camposDe(tabela).forEach((c) => { if (c.pad !== undefined) r[c.c] = c.pad; });
    return r;
  },

  html() {
    const m = MODELO[this.tabela];
    let h = '';
    m.grupos.forEach((g) => {
      const campos = g.campos.filter((c) => !c.so || Sessao.papel() === c.so);
      if (!campos.length) return;
      h += '<fieldset class="fg"><legend>' + esc(g.t) + '</legend>'
        + (g.dica ? '<p class="fgd">' + esc(g.dica) + '</p>' : '')
        + '<div class="fgrid">';
      campos.forEach((c) => { h += this.campo(c); });
      h += '</div></fieldset>';
    });
    return h;
  },

  campo(c) {
    const v = this.registro[c.c];
    const id = 'f_' + c.c;
    const erro = this.erros[c.c];
    const largo = c.largo || c.t === 'area' ? ' largo' : '';
    let dentro = '';

    const comum = 'id="' + id + '" name="' + c.c + '" data-tipo="' + c.t + '"'
      + (c.soLeitura ? ' readonly' : '') + (c.ob ? ' aria-required="true"' : '');

    if (c.t === 'sim') {
      return '<label class="fcampo fsim' + largo + '"><input type="checkbox" ' + comum
        + (v ? ' checked' : '') + '><span><b>' + esc(c.r) + '</b>'
        + (c.dica ? '<small>' + esc(c.dica) + '</small>' : '') + '</span></label>';
    }

    if (c.t === 'area') {
      dentro = '<textarea ' + comum + ' rows="3">' + esc(v || '') + '</textarea>';
    } else if (c.t === 'lista') {
      dentro = '<select ' + comum + '>'
        + (c.ob ? '' : '<option value="">—</option>')
        + (c.op || []).map(([val, rot]) =>
          '<option value="' + esc(val) + '"' + (String(v || '') === String(val) ? ' selected' : '') + '>' + esc(rot) + '</option>'
        ).join('') + '</select>';
    } else if (c.t === 'rel') {
      const lista = Dados.ativos(c.rel);
      const campoNome = c.campo || 'nome';
      const ops = lista.map((r) => {
        let rot = r[campoNome] || r.nome || r.id;
        if (c.rel === 'apartamentos') {
          const u = Dados.um('unidades', r.unidade_id);
          rot = 'Apto ' + r.numero + (u ? ' — ' + u.nome : '');
        } else if (c.rel === 'quartos') {
          const ap = Dados.um('apartamentos', r.apartamento_id);
          rot = 'Quarto ' + r.numero + (ap ? ' — Apto ' + ap.numero : '');
        } else if (c.rel === 'centros_custo') {
          const e = Dados.um('empresas', r.empresa_id);
          rot = r.codigo + ' — ' + r.nome + (e ? ' (' + e.nome + ')' : '');
        }
        return [r.id, rot];
      }).sort((a, b) => String(a[1]).localeCompare(String(b[1]), 'pt-BR', { numeric: true }));
      dentro = '<select ' + comum + '><option value="">—</option>'
        + ops.map(([val, rot]) => '<option value="' + esc(val) + '"' + (v === val ? ' selected' : '') + '>' + esc(rot) + '</option>').join('')
        + '</select>'
        + (ops.length ? '' : '<small class="fav">Nenhum cadastro ainda. Cadastre primeiro em ' + esc(MODELO[c.rel] ? MODELO[c.rel].plural : c.rel) + '.</small>');
    } else if (c.t === 'uf') {
      dentro = '<select ' + comum + '><option value="">—</option>'
        + UFS.map((u) => '<option value="' + u + '"' + (v === u ? ' selected' : '') + '>' + u + '</option>').join('') + '</select>';
    } else if (c.t === 'dias') {
      const sel = Array.isArray(v) ? v : [1, 2, 3, 4, 5, 6];
      dentro = '<div class="fdias" data-campo="' + c.c + '">'
        + ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map((d, i) =>
          '<button type="button" class="fdia" data-a="dia" data-v="' + c.c + ':' + i + '" aria-pressed="'
          + (sel.includes(i)) + '">' + d + '</button>').join('') + '</div>';
    } else if (c.t === 'cor') {
      dentro = '<div class="fcor"><input type="color" ' + comum + ' value="' + esc(v || '#5E646B') + '">'
        + '<span class="fcorv">' + esc(v || '#5E646B') + '</span></div>';
    } else {
      const tipos = { numero: 'text', inteiro: 'text', dinheiro: 'text', data: 'date', hora: 'time', email: 'email' };
      let mostrar = v === undefined || v === null ? '' : v;
      if (c.t === 'dinheiro' && mostrar !== '') mostrar = num(mostrar, 2);
      if (c.t === 'cpf') mostrar = fmtCPF(mostrar);
      if (c.t === 'cnpj') mostrar = fmtCNPJ(mostrar);
      if (c.t === 'telefone') mostrar = fmtTelefone(mostrar);
      if (c.t === 'cep') mostrar = fmtCEP(mostrar);
      const modo = ['numero', 'inteiro', 'dinheiro', 'cpf', 'cnpj', 'telefone', 'cep'].includes(c.t)
        ? ' inputmode="numeric"' : c.t === 'email' ? ' inputmode="email"' : '';
      dentro = '<input type="' + (tipos[c.t] || 'text') + '" ' + comum + modo
        + ' value="' + esc(mostrar) + '">';
    }

    return '<div class="fcampo' + largo + (erro ? ' erro' : '') + '">'
      + '<label for="' + id + '">' + esc(c.r) + (c.ob ? '<i class="ob">*</i>' : '') + '</label>'
      + dentro
      + (erro ? '<small class="fer">' + esc(erro) + '</small>'
        : c.dica && c.t !== 'sim' ? '<small class="fdc">' + esc(c.dica) + '</small>' : '')
      + '</div>';
  },

  /* Lê a tela e devolve o registro pronto para o banco. */
  colher() {
    const r = {};
    camposDe(this.tabela).forEach((c) => {
      if (c.soLeitura) return;
      if (c.t === 'dias') {
        const botoes = $$('[data-campo="' + c.c + '"] .fdia');
        r[c.c] = botoes.map((b, i) => (b.getAttribute('aria-pressed') === 'true' ? i : -1)).filter((i) => i >= 0);
        return;
      }
      const el = $('#f_' + c.c);
      if (!el) return;
      if (c.t === 'sim') { r[c.c] = el.checked; return; }
      let v = el.value;
      if (typeof v === 'string') v = v.trim();
      if (v === '') { r[c.c] = null; return; }
      if (c.t === 'dinheiro' || c.t === 'numero') {
        r[c.c] = Number(String(v).replace(/\./g, '').replace(',', '.'));
      } else if (c.t === 'inteiro') {
        r[c.c] = parseInt(soDigitos(v), 10);
      } else if (['cpf', 'cnpj', 'telefone', 'cep'].includes(c.t)) {
        r[c.c] = soDigitos(v);
      } else if (c.t === 'email') {
        r[c.c] = String(v).toLowerCase();
      } else {
        r[c.c] = v;
      }
    });
    return r;
  },

  validar(r) {
    const e = {};
    camposDe(this.tabela).forEach((c) => {
      const v = r[c.c];
      if (c.ob && (v === null || v === undefined || v === '')) { e[c.c] = 'Precisa preencher.'; return; }
      if (v === null || v === undefined || v === '') return;
      if (c.t === 'cpf' && !validaCPF(v)) e[c.c] = 'Este CPF não confere.';
      if (c.t === 'cnpj' && !validaCNPJ(v)) e[c.c] = 'Este CNPJ não confere.';
      if (c.t === 'email' && !validaEmail(v)) e[c.c] = 'Este e-mail não parece certo.';
      if (c.t === 'cep' && String(v).length !== 8) e[c.c] = 'O CEP tem 8 números.';
      if (c.t === 'telefone' && String(v).length < 10) e[c.c] = 'Faltam números no telefone.';
      if ((c.t === 'numero' || c.t === 'inteiro' || c.t === 'dinheiro') && isNaN(v)) e[c.c] = 'Só números aqui.';
    });
    /* Regras que dependem de mais de um campo */
    if (this.tabela === 'perfis') {
      if ((r.hora_inicio && !r.hora_fim) || (!r.hora_inicio && r.hora_fim)) {
        e.hora_fim = 'Preencha os dois horários, ou deixe os dois vazios.';
      }
      if (r.hora_inicio && r.hora_fim && minutosDe(r.hora_fim) <= minutosDe(r.hora_inicio)) {
        e.hora_fim = 'O fim precisa ser depois do começo.';
      }
      if (r.papel === 'contratante' && !r.empresa_id) e.empresa_id = 'O papel Contratante precisa de uma empresa.';
    }
    if (this.tabela === 'contratos' && r.fim && r.inicio && r.fim < r.inicio) {
      e.fim = 'O fim não pode ser antes do início.';
    }
    if (this.tabela === 'contratos' && r.dia_corte_1 && (r.dia_corte_1 < 1 || r.dia_corte_1 > 28)) {
      e.dia_corte_1 = 'Use um dia entre 1 e 28.';
    }
    return e;
  },

  async salvar() {
    const r = this.colher();
    this.erros = this.validar(r);
    if (Object.keys(this.erros).length) {
      const corpo = $('#form');
      if (corpo) corpo.innerHTML = this.html();
      const primeiro = $('.fcampo.erro input, .fcampo.erro select, .fcampo.erro textarea');
      if (primeiro) primeiro.focus();
      avisar('Faltou alguma coisa', 'Confira os campos marcados em vermelho.', 'atencao');
      return;
    }
    const botao = $('[data-a="salvarform"]');
    if (botao) { botao.disabled = true; botao.textContent = 'Salvando…'; }
    try {
      let salvo;
      if (this.registro.id) {
        salvo = await Dados.atualizar(this.tabela, this.registro.id, r);
        Dados.registrar('Editou ' + MODELO[this.tabela].titulo.toLowerCase(), {
          entidade: this.tabela, entidade_id: this.registro.id,
        });
      } else {
        salvo = await Dados.inserir(this.tabela, r);
        Dados.registrar('Cadastrou ' + MODELO[this.tabela].titulo.toLowerCase(), {
          entidade: this.tabela, entidade_id: salvo ? salvo.id : null,
        });
      }
      Janela.fechar();
      avisar(MODELO[this.tabela].titulo + ' salvo', '', 'ok');
      if (this.aoSalvar) this.aoSalvar(salvo);
      else desenhar();
    } catch (e) {
      if (botao) { botao.disabled = false; botao.innerHTML = ic('ok', 17) + 'Salvar'; }
      avisar('Não consegui salvar', e.mensagem || 'Tente de novo.', 'erro');
    }
  },
};

/* Máscara enquanto digita, sem atrapalhar quem apaga. */
function mascarar(el) {
  const t = el.dataset.tipo;
  const pos = el.selectionStart;
  const antes = el.value.length;
  if (t === 'cpf') el.value = fmtCPF(soDigitos(el.value).slice(0, 11));
  else if (t === 'cnpj') el.value = fmtCNPJ(soDigitos(el.value).slice(0, 14));
  else if (t === 'telefone') el.value = fmtTelefone(soDigitos(el.value).slice(0, 11));
  else if (t === 'cep') el.value = fmtCEP(soDigitos(el.value).slice(0, 8));
  else return;
  const dif = el.value.length - antes;
  try { el.setSelectionRange(pos + dif, pos + dif); } catch (e) { /* nada */ }
}

/* Onde o portal está agora. */
const Tela = {
  atual: 'visao',
  unidade: null,
  cadastro: 'empresas',
  busca: '',
  regFiltro: 'tudo',
  regBusca: '',
  ehCelular() { return window.matchMedia('(max-width: 760px)').matches; },
};
