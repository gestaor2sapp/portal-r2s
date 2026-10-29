/* ============================================================
   PORTAL R2S HOSPEDAGEM — NÚCLEO
   Conversa com o banco, guarda a sessão e segura os registros
   quando a internet cai. Nada de dado fixo mora aqui.
   ============================================================ */
'use strict';

const CFG = window.R2S || {};

/* ------------------------------------------------- utilidades */

function esc(v) {
  if (v === null || v === undefined) return '';
  return String(v).replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));
}
function $(s, raiz) { return (raiz || document).querySelector(s); }
function $$(s, raiz) { return Array.from((raiz || document).querySelectorAll(s)); }

function p2(n) { return String(n).padStart(2, '0'); }

/* ------------------------------------------------------------
   DATA E HORA — sempre no horário de Brasília
   ------------------------------------------------------------
   O banco guarda tudo em UTC, que é o certo: não muda com fuso
   nem com horário de verão. Mas ninguém em Macaé quer ler UTC, e
   pior: uma entrada às 21:30 vira 00:30 do dia seguinte em UTC, o
   que jogaria a diária para o dia errado no boletim. Então toda
   conversa com a tela e toda conta de dia passam por aqui.

   Duas coisas diferentes chegam do banco:
     · data pura  "2026-10-28"            — não tem fuso, não converte
     · instante   "2026-10-28T23:33:00Z"  — tem fuso, converte
   ------------------------------------------------------------ */

const FUSO = CFG.fuso || 'America/Sao_Paulo';

const RELOGIO = new Intl.DateTimeFormat('pt-BR', {
  timeZone: FUSO, year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false,
});

function ehDataPura(v) {
  return typeof v === 'string' && v.length === 10 && v[4] === '-' && v[7] === '-';
}

/* Quebra um instante nos pedaços que Brasília enxerga. */
function emBrasilia(v) {
  if (!v) return null;
  const d = v instanceof Date ? v : new Date(v);
  if (isNaN(d.getTime())) return null;
  const o = {};
  RELOGIO.formatToParts(d).forEach((x) => { if (x.type !== 'literal') o[x.type] = x.value; });
  if (o.hour === '24') o.hour = '00';
  return o;
}

/* O dia (AAAA-MM-DD) a que um instante pertence em Brasília.
   É esta função que decide em que diária a entrada cai.        */
function diaDe(v) {
  if (!v) return '';
  if (ehDataPura(v)) return v;
  const b = emBrasilia(v);
  return b ? b.year + '-' + b.month + '-' + b.day : String(v).slice(0, 10);
}

function hoje() { return diaDe(new Date()); }

function dataBR(v) {
  if (!v) return '';
  const dia = diaDe(v);
  if (!dia) return '';
  const p = dia.split('-');
  return p[2] + '/' + p[1] + '/' + p[0];
}

function dataCurta(v) {
  if (!v) return '';
  const p = diaDe(v).split('-');
  return p.length === 3 ? p[2] + '/' + p[1] : '';
}

function horaBR(v) {
  if (!v || ehDataPura(v)) return '';
  const b = emBrasilia(v);
  return b ? b.hour + ':' + b.minute : '';
}

function dataHoraBR(v) {
  if (!v) return '';
  const h = horaBR(v);
  return h ? dataBR(v) + ' ' + h : dataBR(v);
}

/* Para gravar. O banco recebe UTC; quem traduz é a tela. */
function agoraISO() { return new Date().toISOString(); }

function horaAgora() {
  const b = emBrasilia(new Date());
  return b ? b.hour + ':' + b.minute : '00:00';
}

/* Minutos desde a meia-noite, em Brasília. Usado na trava do app. */
function minutosAgora() {
  const b = emBrasilia(new Date());
  return b ? Number(b.hour) * 60 + Number(b.minute) : 0;
}

/* Dia da semana em Brasília: 0 domingo … 6 sábado. */
function diaDaSemana(v) {
  const dia = diaDe(v || new Date());
  if (!dia) return new Date().getDay();
  return new Date(dia + 'T12:00:00Z').getUTCDay();
}

const SEMANA = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
  'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

function porExtenso(v) {
  const dia = diaDe(v || new Date());
  if (!dia) return '';
  const p = dia.split('-');
  return SEMANA[diaDaSemana(dia)] + ', ' + Number(p[2]) + ' de ' + MESES[Number(p[1]) - 1];
}

/* Contas de dia trabalham em data pura: nada de fuso no meio. */
function diasEntre(a, b) {
  const d1 = diaDe(a), d2 = diaDe(b);
  if (!d1 || !d2) return 0;
  return Math.round((Date.parse(d2 + 'T12:00:00Z') - Date.parse(d1 + 'T12:00:00Z')) / 86400000);
}

function somaDias(v, n) {
  const dia = diaDe(v);
  if (!dia) return '';
  const d = new Date(Date.parse(dia + 'T12:00:00Z') + n * 86400000);
  return d.getUTCFullYear() + '-' + p2(d.getUTCMonth() + 1) + '-' + p2(d.getUTCDate());
}

function minutosDe(hhmm) {
  if (!hhmm) return 0;
  const p = String(hhmm).split(':');
  return Number(p[0]) * 60 + Number(p[1] || 0);
}

/* Dinheiro e números */
function brl(v) {
  const n = Number(v || 0);
  return 'R$ ' + n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
function num(v, casas) {
  const n = Number(v || 0);
  return n.toLocaleString('pt-BR', { minimumFractionDigits: casas || 0, maximumFractionDigits: casas === undefined ? 2 : casas });
}

/* ------------------------------------------------------------
   USUÁRIO OU E-MAIL
   A faxineira não precisa ter e-mail nem digitar arroba. Ela entra
   com um usuário curto, e o portal completa com o domínio interno
   antes de falar com o banco. Quem tem e-mail entra com o e-mail.
   ------------------------------------------------------------ */

const DOMINIO_EQUIPE = (CFG.dominioEquipe || 'equipe.local').toLowerCase();

function limpaUsuario(v) {
  return String(v || '').trim().toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')   // tira acento
    .replace(/[^a-z0-9._-]/g, '');
}

function paraEmail(identificador) {
  const v = String(identificador || '').trim().toLowerCase();
  if (!v) return '';
  if (v.includes('@')) return v;
  return limpaUsuario(v) + '@' + DOMINIO_EQUIPE;
}

function ehUsuarioDaEquipe(email) {
  return String(email || '').toLowerCase().endsWith('@' + DOMINIO_EQUIPE);
}

/* Como mostrar na tela: usuário da equipe aparece sem o domínio. */
function comoEntra(email) {
  const v = String(email || '');
  return ehUsuarioDaEquipe(v) ? v.split('@')[0] : v;
}

/* Tipo de cama por extenso. Campo em branco não derruba a tela. */
const CAMAS = {
  solteiro: 'solteiro', casal: 'casal',
  beliche_alto: 'beliche de cima', beliche_baixo: 'beliche de baixo',
};
function tipoDeCama(leito) {
  const t = leito && leito.tipo;
  if (!t) return 'sem tipo definido';
  return CAMAS[t] || String(t).replace(/_/g, ' ');
}

/* Plural sem gambiarra: "1 bloqueado", "2 bloqueados". */
function plural(n, um, muitos) {
  return n + ' ' + (n === 1 ? um : muitos);
}

/* Documentos */
function soDigitos(v) { return String(v || '').replace(/\D/g, ''); }
function fmtCPF(v) {
  const d = soDigitos(v);
  if (d.length !== 11) return v || '';
  return d.slice(0, 3) + '.' + d.slice(3, 6) + '.' + d.slice(6, 9) + '-' + d.slice(9);
}
function fmtCNPJ(v) {
  const d = soDigitos(v);
  if (d.length !== 14) return v || '';
  return d.slice(0, 2) + '.' + d.slice(2, 5) + '.' + d.slice(5, 8) + '/' + d.slice(8, 12) + '-' + d.slice(12);
}
function fmtTelefone(v) {
  const d = soDigitos(v);
  if (d.length === 11) return '(' + d.slice(0, 2) + ') ' + d.slice(2, 7) + '-' + d.slice(7);
  if (d.length === 10) return '(' + d.slice(0, 2) + ') ' + d.slice(2, 6) + '-' + d.slice(6);
  return v || '';
}
function fmtCEP(v) {
  const d = soDigitos(v);
  return d.length === 8 ? d.slice(0, 5) + '-' + d.slice(5) : (v || '');
}
function validaCPF(v) {
  const c = soDigitos(v);
  if (c.length !== 11 || /^(\d)\1{10}$/.test(c)) return false;
  let s = 0;
  for (let i = 0; i < 9; i++) s += Number(c[i]) * (10 - i);
  let d1 = (s * 10) % 11; if (d1 === 10) d1 = 0;
  if (d1 !== Number(c[9])) return false;
  s = 0;
  for (let i = 0; i < 10; i++) s += Number(c[i]) * (11 - i);
  let d2 = (s * 10) % 11; if (d2 === 10) d2 = 0;
  return d2 === Number(c[10]);
}
function validaCNPJ(v) {
  const c = soDigitos(v);
  if (c.length !== 14 || /^(\d)\1{13}$/.test(c)) return false;
  const calc = (base) => {
    let peso = base.length - 7, soma = 0;
    for (let i = 0; i < base.length; i++) {
      soma += Number(base[i]) * peso--;
      if (peso < 2) peso = 9;
    }
    const r = soma % 11;
    return r < 2 ? 0 : 11 - r;
  };
  return calc(c.slice(0, 12)) === Number(c[12]) && calc(c.slice(0, 13)) === Number(c[13]);
}
function validaEmail(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(v || '').trim()); }

function uuidLocal() {
  if (crypto && crypto.randomUUID) return crypto.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = Math.random() * 16 | 0;
    return (c === 'x' ? r : (r & 0x3 | 0x8)).toString(16);
  });
}

/* ============================================================
   BANCO — chamadas ao Supabase
   ============================================================ */

const Banco = {
  configurado() { return !!(CFG.url && CFG.chave); },

  cabecalhos(comToken) {
    const h = { apikey: CFG.chave, 'Content-Type': 'application/json' };
    const t = Sessao.token();
    h.Authorization = 'Bearer ' + (comToken === false ? CFG.chave : (t || CFG.chave));
    return h;
  },

  async chamar(caminho, opcoes) {
    if (!this.configurado()) throw new ErroR2S('semConfig', 'O portal ainda não foi ligado ao banco de dados.');
    const o = opcoes || {};
    let resposta;
    try {
      resposta = await fetch(CFG.url + caminho, {
        method: o.metodo || 'GET',
        headers: Object.assign(this.cabecalhos(), o.cabecalhos || {}),
        body: o.corpo === undefined ? undefined : JSON.stringify(o.corpo),
      });
    } catch (e) {
      throw new ErroR2S('semRede', 'Sem conexão com a internet.');
    }

    if (resposta.status === 401 && !o.jaRenovou) {
      const ok = await Sessao.renovar();
      if (ok) return this.chamar(caminho, Object.assign({}, o, { jaRenovou: true }));
      Sessao.limpar();
      throw new ErroR2S('semSessao', 'A sua sessão expirou. Entre de novo.');
    }

    const texto = await resposta.text();
    let corpo = null;
    if (texto) { try { corpo = JSON.parse(texto); } catch (e) { corpo = texto; } }

    if (!resposta.ok) {
      throw new ErroR2S(
        (corpo && corpo.code) || String(resposta.status),
        traduzErro(corpo, resposta.status),
        corpo
      );
    }
    return corpo;
  },

  /* ---------------- tabelas ---------------- */

  async listar(tabela, filtros) {
    const q = montarConsulta(filtros);
    return (await this.chamar('/rest/v1/' + tabela + q)) || [];
  },

  async um(tabela, id) {
    const r = await this.listar(tabela, { id: 'eq.' + id, limite: 1 });
    return r[0] || null;
  },

  /* O "semVolta" existe por um motivo de regra, não de desempenho.
     Um INSERT que pede a linha de volta vira, no banco, um
     INSERT ... RETURNING — e RETURNING passa pela regra de LEITURA
     da tabela. No registro de atividades só a gestão lê. Então a
     camareira inseria, o banco tentava devolver a linha, esbarrava
     na própria regra e desfazia tudo. Gravar sem pedir a volta é o
     que faz o registro da equipe existir.                        */
  async inserir(tabela, registro, opcoes) {
    const o = opcoes || {};
    const r = await this.chamar('/rest/v1/' + tabela, {
      metodo: 'POST',
      corpo: registro,
      cabecalhos: { Prefer: o.semVolta ? 'return=minimal' : 'return=representation' },
    });
    return Array.isArray(r) ? r[0] : r;
  },

  async atualizar(tabela, id, campos) {
    const r = await this.chamar('/rest/v1/' + tabela + '?id=eq.' + encodeURIComponent(id), {
      metodo: 'PATCH',
      corpo: campos,
      cabecalhos: { Prefer: 'return=representation' },
    });
    return Array.isArray(r) ? r[0] : r;
  },

  async apagar(tabela, id) {
    return this.chamar('/rest/v1/' + tabela + '?id=eq.' + encodeURIComponent(id), { metodo: 'DELETE' });
  },

  async funcao(nome, argumentos) {
    return this.chamar('/rest/v1/rpc/' + nome, { metodo: 'POST', corpo: argumentos || {} });
  },

  /* ---------------- autenticação ---------------- */

  async autenticar(caminho, corpo, comToken) {
    let resposta;
    try {
      resposta = await fetch(CFG.url + '/auth/v1/' + caminho, {
        method: 'POST',
        headers: comToken
          ? { apikey: CFG.chave, 'Content-Type': 'application/json', Authorization: 'Bearer ' + Sessao.token() }
          : { apikey: CFG.chave, 'Content-Type': 'application/json' },
        body: JSON.stringify(corpo || {}),
      });
    } catch (e) {
      throw new ErroR2S('semRede', 'Sem conexão com a internet.');
    }
    const texto = await resposta.text();
    let r = null;
    if (texto) { try { r = JSON.parse(texto); } catch (e) { r = texto; } }
    if (!resposta.ok) throw new ErroR2S((r && r.error_code) || String(resposta.status), traduzErro(r, resposta.status), r);
    return r;
  },

  /* ---------------- fotos ---------------- */

  /* Sobe a foto e devolve o CAMINHO, não um endereço aberto.
     Os baldes são fechados: ver a foto exige assinatura.        */
  async subirFoto(balde, caminho, arquivo) {
    let resposta;
    try {
      resposta = await fetch(CFG.url + '/storage/v1/object/' + balde + '/' + caminho, {
        method: 'POST',
        headers: {
          apikey: CFG.chave,
          Authorization: 'Bearer ' + Sessao.token(),
          'Content-Type': arquivo.type || 'image/jpeg',
          'x-upsert': 'true',
        },
        body: arquivo,
      });
    } catch (e) {
      throw new ErroR2S('semRede', 'Sem conexão para enviar a foto.');
    }
    if (!resposta.ok) {
      const c = await resposta.json().catch(() => null);
      throw new ErroR2S('foto', traduzErro(c, resposta.status) || 'Não consegui enviar a foto.');
    }
    return balde + '/' + caminho;
  },

  /* Endereços assinados, em lote, válidos por uma hora. */
  async assinarLote(balde, caminhos) {
    const r = await this.chamar('/storage/v1/object/sign/' + balde, {
      metodo: 'POST',
      corpo: { paths: caminhos, expiresIn: 3600 },
    });
    const saida = {};
    (r || []).forEach((x) => {
      if (x && x.signedURL) saida[balde + '/' + x.path] = CFG.url + '/storage/v1' + x.signedURL;
    });
    return saida;
  },
};

/* ============================================================
   FOTOS — mostra o que está em balde fechado
   Pede o endereço assinado em lote e avisa a tela quando chega.
   ============================================================ */

const PIXEL = 'data:image/gif;base64,R0lGODlhAQABAIAAAO7v7////yH5BAEAAAEALAAAAAABAAEAAAICTAEAOw==';

const Fotos = {
  cache: {},        // caminho -> { url, expira }
  fila: {},         // balde -> Set de caminhos
  agendado: null,

  url(caminho) {
    if (!caminho) return PIXEL;
    if (/^https?:/i.test(caminho)) return caminho;    // endereço já aberto
    const c = this.cache[caminho];
    if (c && c.expira > Date.now()) return c.url;
    this.pedir(caminho);
    return PIXEL;
  },

  pedir(caminho) {
    const corte = caminho.indexOf('/');
    if (corte < 1) return;
    const balde = caminho.slice(0, corte);
    (this.fila[balde] = this.fila[balde] || new Set()).add(caminho.slice(corte + 1));
    if (this.agendado) return;
    this.agendado = setTimeout(() => { this.resolver(); }, 60);
  },

  async resolver() {
    this.agendado = null;
    const baldes = Object.keys(this.fila);
    if (!baldes.length) return;
    let achou = false;
    for (const balde of baldes) {
      const caminhos = Array.from(this.fila[balde]);
      delete this.fila[balde];
      try {
        const mapa = await Banco.assinarLote(balde, caminhos);
        Object.keys(mapa).forEach((k) => {
          this.cache[k] = { url: mapa[k], expira: Date.now() + 3300000 };
          achou = true;
        });
      } catch (e) { /* sem foto é melhor que tela quebrada */ }
    }
    if (achou && typeof desenhar === 'function') desenhar();
  },
};

function montarConsulta(filtros) {
  const f = Object.assign({}, filtros || {});
  const partes = [];
  partes.push('select=' + (f.select || '*'));
  delete f.select;
  if (f.ordem) { partes.push('order=' + f.ordem); delete f.ordem; }
  if (f.limite) { partes.push('limit=' + f.limite); delete f.limite; }
  Object.keys(f).forEach((k) => {
    if (f[k] !== undefined && f[k] !== null) partes.push(encodeURIComponent(k) + '=' + encodeURIComponent(f[k]));
  });
  return '?' + partes.join('&');
}

/* Erros em português, não em jargão de banco. */
function ErroR2S(codigo, mensagem, bruto) {
  this.codigo = codigo; this.mensagem = mensagem; this.bruto = bruto;
  this.message = mensagem;
}
ErroR2S.prototype = Object.create(Error.prototype);

function traduzErro(corpo, status) {
  const m = (corpo && (corpo.message || corpo.msg || corpo.error_description || corpo.error)) || '';
  const t = String(m).toLowerCase();

  if (t.includes('invalid login credentials')) return 'E-mail ou senha incorretos.';
  if (t.includes('email not confirmed')) return 'Este e-mail ainda não foi confirmado. Procure a mensagem na caixa de entrada.';
  if (t.includes('user already registered')) return 'Já existe uma conta com este e-mail.';
  if (t.includes('password should be at least')) return 'A senha precisa ter pelo menos 6 caracteres.';
  if (t.includes('duplicate key') || (corpo && corpo.code === '23505')) {
    if (t.includes('cnpj')) return 'Já existe um cadastro com este CNPJ.';
    if (t.includes('cpf')) return 'Já existe um cadastro com este CPF.';
    if (t.includes('codigo')) return 'Já existe um centro de custo com este código nesta empresa.';
    if (t.includes('numero')) return 'Já existe um registro com este número.';
    return 'Este registro já existe.';
  }
  if (corpo && corpo.code === '23503') return 'Não dá para fazer isso: há outros registros ligados a este.';
  if (corpo && corpo.code === '23502') return 'Falta preencher um campo obrigatório.';
  if (corpo && corpo.code === '42501') return 'O seu perfil não tem permissão para isso.';
  if (t.includes('row-level security') || t.includes('violates row-level')) {
    return 'O seu perfil não tem permissão para isso. Se for a equipe de limpeza, confira o horário.';
  }
  if (t.includes('fora do expediente') || t.includes('expediente')) {
    return 'O app da limpeza só funciona dentro do horário de trabalho. A tentativa ficou registrada.';
  }
  if (status === 401 || status === 403) return 'O seu perfil não tem permissão para isso.';
  if (status === 404) return 'Não encontrei esse registro.';
  if (status >= 500) return 'O banco de dados não respondeu. Tente de novo em instantes.';
  return m || 'Alguma coisa deu errado. Tente de novo.';
}

/* ============================================================
   ESCALA — com que tamanho o portal abre no computador
   O navegador não deixa a página mexer no zoom dele, então o
   portal desenha menor por conta própria. O ajuste fica
   guardado neste aparelho.
   ============================================================ */

const Escala = {
  chave: 'r2s.escala',

  /* Mede o que de fato sobrou e corrige.
     Um elemento com zoom não tem largura previsível entre
     navegadores: uns descontam a escala sozinhos, outros não. Em
     vez de confiar num comportamento, o portal compara a largura
     real do conteúdo com a da janela e fecha a diferença. É o que
     garante que não fique faixa vazia à direita em computador
     nenhum. Roda ao trocar a escala e ao mudar o tamanho da janela. */
  aferir(forcar) {
    const raiz = document.getElementById('raiz');
    const est = document.documentElement.style;
    if (!raiz || document.body.dataset.modo !== 'portal' || window.innerWidth <= 760) {
      this.ultima = null;
      est.setProperty('--ajustel', '1'); est.setProperty('--ajustea', '1');
      return;
    }
    /* Medir custa um quadro em que o ajuste volta a 1 — e isso
       piscaria a cada clique se fosse feito a cada desenho. Só
       mede de novo quando a janela ou a escala mudaram.          */
    const agora = window.innerWidth + 'x' + window.innerHeight + '@' + this.ler();
    if (!forcar && this.ultima === agora) return;
    this.ultima = agora;
    est.setProperty('--ajustel', '1'); est.setProperty('--ajustea', '1');
    requestAnimationFrame(() => {
      const c = raiz.getBoundingClientRect();
      if (c.width > 0 && Math.abs(window.innerWidth - c.width) > 1) {
        est.setProperty('--ajustel', (window.innerWidth / c.width).toFixed(4));
      }
      if (c.height > 0 && Math.abs(window.innerHeight - c.height) > 1) {
        est.setProperty('--ajustea', (window.innerHeight / c.height).toFixed(4));
      }
    });
  },

  ultima: null,
  opcoes: [80, 90, 100],

  ler() {
    try {
      const v = Number(localStorage.getItem(this.chave));
      if (v >= 70 && v <= 120) return v;
    } catch (e) { /* aba anônima */ }
    const padrao = Number(CFG.escalaPadrao);
    return padrao >= 70 && padrao <= 120 ? padrao : 100;
  },

  aplicar(v) {
    if (v) { try { localStorage.setItem(this.chave, String(v)); } catch (e) { /* nada */ } }
    const atual = v || this.ler();
    document.documentElement.style.setProperty('--escala', (atual / 100).toFixed(2));
    this.aferir(true);
    return atual;
  },
};

/* ============================================================
   SESSÃO — quem está logado
   ============================================================ */

const CHAVE_SESSAO = 'r2s.sessao';

const Sessao = {
  atual: null,
  perfil: null,

  token() { return this.atual && this.atual.access_token; },

  guardar(s) {
    this.atual = s;
    try { localStorage.setItem(CHAVE_SESSAO, JSON.stringify(s)); } catch (e) { /* aba anônima */ }
  },

  retomar() {
    try {
      const bruto = localStorage.getItem(CHAVE_SESSAO);
      if (bruto) this.atual = JSON.parse(bruto);
    } catch (e) { this.atual = null; }
    return this.atual;
  },

  limpar() {
    this.atual = null; this.perfil = null;
    try { localStorage.removeItem(CHAVE_SESSAO); } catch (e) { /* nada */ }
  },

  expirando() {
    if (!this.atual || !this.atual.expires_at) return true;
    return (this.atual.expires_at * 1000) - Date.now() < 120000;
  },

  async entrar(identificador, senha) {
    const s = await Banco.autenticar('token?grant_type=password', {
      email: paraEmail(identificador),
      password: senha,
    });
    this.guardar(s);
    return s;
  },

  async criarConta(identificador, senha, nome) {
    return Banco.autenticar('signup', {
      email: paraEmail(identificador),
      password: senha,
      data: { nome: nome },
    });
  },

  /* O master cria o acesso de outra pessoa SEM perder o próprio:
     a sessão que o cadastro devolve é descartada de propósito.   */
  async criarAcessoDeOutro(identificador, senha, nome) {
    const meu = this.atual;
    const r = await Banco.autenticar('signup', {
      email: paraEmail(identificador),
      password: senha,
      data: { nome: nome },
    });
    this.atual = meu;               // continua sendo o master
    this.guardar(meu);
    const id = (r && (r.id || (r.user && r.user.id))) || null;
    if (!id) throw new ErroR2S('cadastro', 'O acesso foi criado mas não consegui o código dele. Atualize a tela.');
    return id;
  },

  /* Só o master, e o banco confere de novo do lado de lá. */
  async definirSenhaDe(perfilId, senha) {
    const r = await Banco.funcao('definir_senha', { p_perfil: perfilId, p_senha: senha });
    if (r !== 'ok') throw new ErroR2S('senha', r || 'Não consegui trocar a senha.');
    return true;
  },

  async recuperar(identificador) {
    return Banco.autenticar('recover', { email: paraEmail(identificador) });
  },

  async trocarSenha(nova) {
    const r = await fetch(CFG.url + '/auth/v1/user', {
      method: 'PUT',
      headers: { apikey: CFG.chave, 'Content-Type': 'application/json', Authorization: 'Bearer ' + this.token() },
      body: JSON.stringify({ password: nova }),
    });
    if (!r.ok) {
      const c = await r.json().catch(() => null);
      throw new ErroR2S('senha', traduzErro(c, r.status), c);
    }
    return true;
  },

  async renovar() {
    if (!this.atual || !this.atual.refresh_token) return false;
    try {
      const s = await Banco.autenticar('token?grant_type=refresh_token', { refresh_token: this.atual.refresh_token });
      this.guardar(s);
      return true;
    } catch (e) {
      return false;
    }
  },

  async sair() {
    try { await Banco.autenticar('logout', {}, true); } catch (e) { /* já era */ }
    this.limpar();
  },

  /* O link do e-mail traz só o token. Quem é a pessoa, pergunta-se. */
  async carregarUsuario() {
    const r = await fetch(CFG.url + '/auth/v1/user', {
      headers: { apikey: CFG.chave, Authorization: 'Bearer ' + this.token() },
    });
    if (!r.ok) throw new ErroR2S('semSessao', 'Este link não vale mais. Peça outro.');
    const u = await r.json();
    if (!u || !u.id) throw new ErroR2S('semSessao', 'Este link não vale mais. Peça outro.');
    this.atual.user = u;
    this.guardar(this.atual);
    return u;
  },

  async carregarPerfil() {
    const u = this.atual && this.atual.user;
    if (!u) return null;
    const linhas = await Banco.listar('perfis', { id: 'eq.' + u.id, limite: 1 });
    this.perfil = linhas[0] || null;
    if (this.perfil) {
      this.perfil.email = this.perfil.email || u.email;
      Banco.funcao('marcar_acesso').catch(() => {});
    }
    return this.perfil;
  },

  /* atalhos de papel */
  papel() { return this.perfil ? this.perfil.papel : null; },
  eMaster() { return this.papel() === 'master'; },
  veValores() { return !!(this.perfil && (this.perfil.pode_ver_valores || this.perfil.papel === 'master')); },
  eGestao() { return ['master', 'administrativo'].includes(this.papel()); },
  eCampo() { return ['operador', 'camareira', 'manutencao'].includes(this.papel()); },
  nome() { return this.perfil ? (this.perfil.apelido || this.perfil.nome) : ''; },

  /* A trava de horário. O banco recusa de qualquer jeito; aqui é
     só para a pessoa entender o motivo antes de tentar.          */
  temTrava() { return !!(this.perfil && this.perfil.hora_inicio && this.perfil.hora_fim); },
  noExpediente() {
    if (!this.temTrava()) return true;
    const p = this.perfil;
    const dias = p.dias_semana || [1, 2, 3, 4, 5, 6];
    if (!dias.includes(diaDaSemana())) return false;
    const m = minutosAgora();
    return m >= minutosDe(p.hora_inicio) && m < minutosDe(p.hora_fim);
  },
  janela() {
    const p = this.perfil || {};
    return String(p.hora_inicio || '').slice(0, 5) + ' às ' + String(p.hora_fim || '').slice(0, 5);
  },
};

/* Os links que o Supabase manda por e-mail (confirmar cadastro,
   recuperar senha) voltam com a sessão pendurada no endereço.
   Sem ler isso, clicar no link do e-mail não faz nada.        */
function lerVoltaDeEmail() {
  const bruto = String(location.hash || '').replace(/^#/, '');
  if (!bruto) return null;
  const p = new URLSearchParams(bruto);
  const erro = p.get('error_description') || p.get('error');
  const token = p.get('access_token');
  if (!erro && !token) return null;

  /* Tira o token do endereço: ele não pode ficar no histórico. */
  try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* nada */ }

  if (erro) {
    const t = decodeURIComponent(String(erro).replace(/\+/g, ' '));
    return { erro: /expired|invalid/i.test(t) ? 'Este link já venceu. Peça outro.' : t };
  }
  const vida = Number(p.get('expires_in') || 3600);
  return {
    tipo: p.get('type') || 'signup',
    sessao: {
      access_token: token,
      refresh_token: p.get('refresh_token'),
      token_type: 'bearer',
      expires_in: vida,
      expires_at: Math.floor(Date.now() / 1000) + vida,
    },
  };
}

/* ============================================================
   FILA — internet ruim não pode perder registro
   ============================================================ */

const CHAVE_FILA = 'r2s.fila';

const Fila = {
  ler() {
    try { return JSON.parse(localStorage.getItem(CHAVE_FILA) || '[]'); } catch (e) { return []; }
  },
  gravar(f) {
    try { localStorage.setItem(CHAVE_FILA, JSON.stringify(f)); } catch (e) { /* nada */ }
  },
  juntar(operacao) {
    const f = this.ler();
    f.push(Object.assign({ fid: uuidLocal(), em: agoraISO() }, operacao));
    this.gravar(f);
    return f.length;
  },
  pendentes() { return this.ler().length; },

  async enviar() {
    if (!navigator.onLine || !Banco.configurado() || !Sessao.token()) return { enviados: 0, restam: this.pendentes() };
    let f = this.ler();
    let enviados = 0;
    while (f.length) {
      const op = f[0];
      try {
        if (op.tipo === 'inserir') {
          /* O registro nunca pede a linha de volta — vale também
             para o que foi guardado antes desta regra existir. */
          const o = op.opcoes
            || (op.tabela === 'registro_atividades' ? { semVolta: true } : undefined);
          await Banco.inserir(op.tabela, op.dados, o);
        }
        else if (op.tipo === 'atualizar') await Banco.atualizar(op.tabela, op.id, op.dados);
        else if (op.tipo === 'funcao') await Banco.funcao(op.nome, op.dados);
        f.shift(); enviados++;
        this.gravar(f);
      } catch (e) {
        if (e.codigo === 'semRede') break;
        /* Erro permanente (regra do banco): tira da fila e avisa. */
        f.shift(); this.gravar(f);
        if (typeof avisar === 'function') avisar('Um registro não foi aceito', e.mensagem, 'erro');
      }
      f = this.ler();
    }
    return { enviados: enviados, restam: f.length };
  },
};

window.addEventListener('online', () => {
  Fila.enviar().then((r) => {
    if (r.enviados && typeof avisar === 'function') {
      avisar('Conexão de volta', r.enviados + (r.enviados > 1 ? ' registros enviados.' : ' registro enviado.'), 'ok');
      if (typeof recarregar === 'function') recarregar();
    }
  });
});
