/* ============================================================
   PORTAL R2S HOSPEDAGEM — ENTRADA
   Login, criação de conta e recuperação de senha. Nada do
   portal aparece antes de passar por aqui.
   ============================================================ */
'use strict';

/* Lembrar quem entrou neste aparelho — o usuário, nunca a senha.
   Guardar senha num celular que circula pela unidade acabaria com o
   valor do registro: qualquer um que pegasse o aparelho registraria
   limpeza no nome de outra pessoa. O usuário já poupa a digitação
   mais chata, e a senha continua sendo a prova de quem é quem.    */
const CHAVE_LEMBRADO = 'r2s.usuario';

function usuarioLembrado() {
  try { return localStorage.getItem(CHAVE_LEMBRADO) || ''; } catch (e) { return ''; }
}
function lembrarUsuario(v) {
  try {
    if (v) localStorage.setItem(CHAVE_LEMBRADO, v);
    else localStorage.removeItem(CHAVE_LEMBRADO);
  } catch (e) { /* aba anônima */ }
}

const Entrada = {
  modo: 'entrar',      // entrar | criar | recuperar | enviado | aguardando
  erro: null,
  ocupado: false,
  email: usuarioLembrado(),
  lembrar: !!usuarioLembrado(),
  nome: '',

  html() {
    if (!Banco.configurado()) return this.semConfiguracao();
    const m = this.modo;
    let corpo;
    if (m === 'criar') corpo = this.criarConta();
    else if (m === 'recuperar') corpo = this.recuperar();
    else if (m === 'enviado') corpo = this.enviado();
    else if (m === 'aguardando') corpo = this.aguardando();
    else if (m === 'novaSenha') corpo = this.novaSenha();
    else corpo = this.entrar();

    return '<div class="porta">'
      + '<div class="portac">'
      + '<img src="' + IMG.logoBranco + '" alt="R2S Hospedagem, Soluções Logísticas" class="portalogo">'
      + corpo
      + '</div>'
      + '<p class="portarodape">' + esc(CFG.empresa || 'R2S Hospedagem') + '</p>'
      + '</div>';
  },

  /* Reclamar sem redesenhar: quem digitou não perde o que digitou. */
  reclamar(msg) {
    this.erro = msg;
    const form = $('.portaf');
    if (!form) { desenhar(); return; }
    let caixa = form.querySelector('.pmsg');
    if (!caixa) {
      caixa = document.createElement('div');
      const sub = form.querySelector('.portasub');
      if (sub) sub.insertAdjacentElement('afterend', caixa);
      else form.insertAdjacentElement('afterbegin', caixa);
    }
    caixa.className = 'pmsg erro';
    caixa.innerHTML = ic('alerta', 17) + '<span>' + esc(msg) + '</span>';
    caixa.scrollIntoView({ block: 'nearest' });
  },

  caixaErro() {
    return this.erro
      ? '<div class="pmsg erro">' + ic('alerta', 17) + '<span>' + esc(this.erro) + '</span></div>'
      : '';
  },

  entrar() {
    return '<form class="portaf" id="formentrar">'
      + '<h1>Entrar</h1>'
      + '<p class="portasub">Portal de gestão e app da equipe.</p>'
      + this.caixaErro()
      + '<label for="e_email">E-mail ou usuário</label>'
      + '<input id="e_email" type="text" autocapitalize="none" autocorrect="off" spellcheck="false" '
      + 'autocomplete="username" value="' + esc(this.email) + '" '
      + 'placeholder="voce@empresa.com.br" required>'
      + '<small class="portadica">A equipe de campo entra com o usuário que o administrador criou, sem arroba.</small>'
      + '<label for="e_senha">Senha</label>'
      + '<input id="e_senha" type="password" autocomplete="current-password" required'
      + (this.email ? ' autofocus' : '') + '>'
      + '<label class="lembrar"><input type="checkbox" id="e_lembrar"'
      + (this.lembrar ? ' checked' : '') + '>'
      + '<span>Lembrar meu usuário neste aparelho<small>A senha continua sendo pedida toda vez.</small></span>'
      + '</label>'
      + '<button class="b pri lg" type="submit"' + (this.ocupado ? ' disabled' : '') + '>'
      + (this.ocupado ? 'Entrando…' : ic('entrar', 19) + 'Entrar') + '</button>'
      + '<div class="portalinks">'
      + '<button type="button" class="lnk" data-a="modo" data-v="recuperar">Esqueci minha senha</button>'
      + '<button type="button" class="lnk" data-a="modo" data-v="criar">Criar meu acesso</button>'
      + '</div></form>';
  },

  criarConta() {
    return '<form class="portaf" id="formcriar">'
      + '<h1>Criar acesso</h1>'
      + '<p class="portasub">Depois de criar, o administrador libera o seu perfil e diz o que você pode fazer.</p>'
      + this.caixaErro()
      + '<label for="c_nome">Nome completo</label>'
      + '<input id="c_nome" type="text" autocomplete="name" value="' + esc(this.nome) + '" required>'
      + '<label for="c_email">E-mail</label>'
      + '<input id="c_email" type="email" inputmode="email" autocomplete="username" value="' + esc(this.email) + '" required>'
      + '<small class="portadica">Se você é da equipe de campo e não tem e-mail, peça o acesso ao administrador.</small>'
      + '<label for="c_senha">Senha</label>'
      + '<input id="c_senha" type="password" autocomplete="new-password" minlength="6" required>'
      + '<small class="portadica">Pelo menos 6 caracteres.</small>'
      + '<label for="c_senha2">Repita a senha</label>'
      + '<input id="c_senha2" type="password" autocomplete="new-password" required>'
      + '<button class="b pri lg" type="submit"' + (this.ocupado ? ' disabled' : '') + '>'
      + (this.ocupado ? 'Criando…' : 'Criar acesso') + '</button>'
      + '<div class="portalinks"><button type="button" class="lnk" data-a="modo" data-v="entrar">'
      + ic('volta', 15) + 'Voltar para a entrada</button></div></form>';
  },

  recuperar() {
    return '<form class="portaf" id="formrec">'
      + '<h1>Recuperar senha</h1>'
      + '<p class="portasub">Mandamos um link para você escolher outra senha.</p>'
      + this.caixaErro()
      + '<label for="r_email">E-mail</label>'
      + '<input id="r_email" type="email" inputmode="email" value="' + esc(this.email) + '" required>'
      + '<small class="portadica">Precisa ser um e-mail de verdade. Quem entra por usuário pede a senha nova ao administrador.</small>'
      + '<button class="b pri lg" type="submit"' + (this.ocupado ? ' disabled' : '') + '>'
      + (this.ocupado ? 'Enviando…' : 'Enviar o link') + '</button>'
      + '<div class="portalinks"><button type="button" class="lnk" data-a="modo" data-v="entrar">'
      + ic('volta', 15) + 'Voltar para a entrada</button></div></form>';
  },

  enviado() {
    return '<div class="portaf"><div class="pok">' + ic('ok', 30, 'var(--vd)') + '</div>'
      + '<h1>Confira o seu e-mail</h1>'
      + '<p class="portasub">Mandamos uma mensagem para <b>' + esc(this.email) + '</b>. '
      + 'Se não chegar em alguns minutos, olhe no spam.</p>'
      + '<button class="b lg" data-a="modo" data-v="entrar">Voltar para a entrada</button></div>';
  },

  aguardando() {
    const p = Sessao.perfil;
    return '<div class="portaf"><div class="pok am">' + ic('relogio', 30, 'var(--am-t)') + '</div>'
      + '<h1>Acesso em análise</h1>'
      + '<p class="portasub">Olá' + (p && p.nome ? ', ' + esc(p.nome.split(' ')[0]) : '') + '. '
      + 'A sua conta foi criada. Falta o administrador liberar e dizer o que você pode fazer no sistema.</p>'
      + (p && p.email ? '<p class="portasub">Você entra com: <b>' + esc(comoEntra(p.email)) + '</b></p>' : '')
      + '<button class="b lg" data-a="recarregarperfil">' + ic('sync', 17) + 'Já liberaram, conferir</button>'
      + '<div class="portalinks"><button class="lnk" data-a="sair">Sair</button></div></div>';
  },

  novaSenha() {
    return '<form class="portaf" id="formnova">'
      + '<h1>Escolha uma senha nova</h1>'
      + '<p class="portasub">Você veio pelo link do e-mail. Digite a senha que vai usar daqui em diante.</p>'
      + this.caixaErro()
      + '<label for="n_senha">Senha nova</label>'
      + '<input id="n_senha" type="password" autocomplete="new-password" minlength="6" required>'
      + '<small class="portadica">Pelo menos 6 caracteres.</small>'
      + '<label for="n_senha2">Repita a senha</label>'
      + '<input id="n_senha2" type="password" autocomplete="new-password" required>'
      + '<button class="b pri lg" type="submit"' + (this.ocupado ? ' disabled' : '') + '>'
      + (this.ocupado ? 'Guardando…' : ic('cadeado', 19) + 'Guardar a senha') + '</button>'
      + '</form>';
  },

  semConfiguracao() {
    return '<div class="porta"><div class="portac">'
      + '<img src="' + IMG.logoBranco + '" alt="R2S Hospedagem" class="portalogo">'
      + '<div class="portaf"><div class="pok am">' + ic('banco', 30, 'var(--am-t)') + '</div>'
      + '<h1>Falta ligar o banco</h1>'
      + '<p class="portasub">O portal está no ar, mas ainda não sabe onde guardar os dados. '
      + 'Abra o arquivo <code>app/config.js</code> e preencha o endereço e a chave do Supabase.</p>'
      + '<pre class="portacod">window.R2S = {\n  url: \'https://xxxx.supabase.co\',\n  chave: \'eyJhbGciOi...\',\n};</pre>'
      + '<p class="portasub">Os dois valores estão no Supabase, em <b>Settings &rsaquo; API</b>.</p>'
      + '</div></div></div>';
  },

  /* ------------------------------------------------ ações */

  async fazerLogin() {
    const email = $('#e_email').value;
    const senha = $('#e_senha').value;
    const caixa = $('#e_lembrar');
    this.lembrar = !!(caixa && caixa.checked);
    lembrarUsuario(this.lembrar ? email : '');
    this.email = email;
    this.erro = null;
    this.ocupado = true;
    desenhar();
    try {
      await Sessao.entrar(email, senha);
      await iniciarSessao();
    } catch (e) {
      this.ocupado = false;
      this.erro = e.mensagem || 'Não consegui entrar.';
      desenhar();
      const campo = $('#e_senha');
      if (campo) { campo.value = ''; campo.focus(); }
    }
  },

  async fazerCriarConta() {
    const nome = $('#c_nome').value.trim();
    const email = $('#c_email').value.trim();
    const senha = $('#c_senha').value;
    const senha2 = $('#c_senha2').value;
    this.erro = null;
    this.nome = nome; this.email = email;
    if (nome.split(/\s+/).length < 2) { this.reclamar('Escreva o nome completo.'); return; }
    if (!validaEmail(email)) { this.reclamar('Este e-mail não parece certo.'); return; }
    if (senha.length < 6) { this.reclamar('A senha precisa ter pelo menos 6 caracteres.'); return; }
    if (senha !== senha2) { this.reclamar('As duas senhas não são iguais.'); return; }
    this.ocupado = true;
    desenhar();
    try {
      const r = await Sessao.criarConta(email, senha, nome);
      this.ocupado = false;
      /* Com confirmação de e-mail ligada, não vem sessão. */
      if (r && r.access_token) {
        Sessao.guardar(r);
        await iniciarSessao();
      } else {
        this.modo = 'enviado';
        desenhar();
      }
    } catch (e) {
      this.ocupado = false;
      this.erro = e.mensagem || 'Não consegui criar a conta.';
      desenhar();
    }
  },

  async fazerNovaSenha() {
    const nova = $('#n_senha').value;
    this.erro = null;
    if (nova.length < 6) { this.reclamar('A senha precisa ter pelo menos 6 caracteres.'); return; }
    if (nova !== $('#n_senha2').value) { this.reclamar('As duas senhas não são iguais.'); return; }
    this.ocupado = true;
    desenhar();
    try {
      await Sessao.trocarSenha(nova);
      this.ocupado = false;
      await iniciarSessao();
    } catch (e) {
      this.ocupado = false;
      this.erro = e.mensagem || 'Não consegui guardar a senha.';
      desenhar();
    }
  },

  async fazerRecuperar() {
    const email = $('#r_email').value.trim();
    this.erro = null;
    this.email = email;
    if (!email.includes('@')) {
      this.reclamar('Quem entra por usuário não recebe e-mail. Peça ao administrador para definir uma senha nova.');
      return;
    }
    if (!validaEmail(email)) { this.reclamar('Este e-mail não parece certo.'); return; }
    this.ocupado = true;
    desenhar();
    try {
      await Sessao.recuperar(email);
    } catch (e) { /* não revela se o e-mail existe */ }
    this.ocupado = false;
    this.modo = 'enviado';
    desenhar();
  },
};

/* "Entrou no sistema" uma vez por entrada, não uma por recarga.
   Esta função roda toda vez que a página abre e a sessão é retomada
   — apertar F5 não é entrar no sistema. Sem esta marca, o registro
   enchia de linhas repetidas e escondia o que importava: quem de
   fato entrou e o que fez.                                        */
function registrarEntrada() {
  const p = Sessao.perfil;
  if (!p) return;
  try {
    const marca = p.id + '|' + hoje();
    if (sessionStorage.getItem('r2s.entrada') === marca) return;
    sessionStorage.setItem('r2s.entrada', marca);
  } catch (e) { /* navegador sem sessionStorage: grava assim mesmo */ }
  Dados.registrar('Entrou no sistema', { unidade_id: p.unidade_padrao_id || null });
}

function esqueceEntrada() {
  try { sessionStorage.removeItem('r2s.entrada'); } catch (e) { /* nada */ }
}

/* ------------------------------------------------------------
   Depois do login: carrega o perfil, decide para onde mandar.
   ------------------------------------------------------------ */
async function iniciarSessao() {
  Estado.carregando = true;
  Entrada.ocupado = false;
  desenhar();
  try {
    const perfil = await Sessao.carregarPerfil();
    if (!perfil) {
      /* O gatilho do banco cria o perfil no cadastro. Se não há,
         é conta criada antes do gatilho: cria agora. */
      try {
        await Banco.inserir('perfis', {
          id: Sessao.atual.user.id,
          nome: (Sessao.atual.user.user_metadata || {}).nome || Sessao.atual.user.email,
          email: Sessao.atual.user.email,
          papel: 'camareira',
          ativo: false,
        });
        await Sessao.carregarPerfil();
      } catch (e) { /* segue para a tela de espera */ }
    }
    if (!Sessao.perfil || Sessao.perfil.ativo === false) {
      Estado.carregando = false;
      Entrada.modo = 'aguardando';
      desenhar();
      return;
    }
    await Dados.carregar();
    if (typeof esqueceBloqueioGravado === 'function') esqueceBloqueioGravado();
    registrarEntrada();
    Estado.carregando = false;
    Estado.dentro = true;
    Tela.unidade = Sessao.perfil.unidade_padrao_id || (Dados.ativos('unidades')[0] || {}).id || null;
    Tela.atual = telaInicial();
    Fila.enviar();
    desenhar();
  } catch (e) {
    Estado.carregando = false;
    Entrada.erro = e.mensagem || 'Não consegui carregar os seus dados.';
    Entrada.modo = 'entrar';
    desenhar();
  }
}

function telaInicial() {
  const papel = Sessao.papel();
  if (papel === 'camareira') return 'app';
  if (papel === 'operador') return Tela.ehCelular() ? 'app' : 'quadro';
  if (papel === 'manutencao') return 'avarias';
  if (papel === 'contratante') return 'medicao';
  return 'visao';
}

async function sairDoSistema() {
  const pend = Fila.pendentes();
  if (pend) {
    confirmar('Ainda há ' + pend + ' registro' + (pend > 1 ? 's' : '') + ' para enviar',
      'Se sair agora eles ficam guardados neste aparelho e sobem quando você entrar de novo com internet.',
      'Sair mesmo assim', async () => { await mesmoSair(); }, true);
    return;
  }
  await mesmoSair();
}

async function mesmoSair() {
  Dados.registrar('Saiu do sistema');
  esqueceEntrada();
  /* A tela de entrada volta ao que foi lembrado — e só a isso. Sem
     esta linha, o campo ficaria com quem acabou de sair, mesmo que
     a pessoa não tenha pedido para ser lembrada.                  */
  Entrada.email = usuarioLembrado();
  Entrada.lembrar = !!Entrada.email;
  await Sessao.sair();
  Estado.dentro = false;
  Entrada.modo = 'entrar';
  Entrada.erro = null;
  Janela.fechar();
  desenhar();
}
