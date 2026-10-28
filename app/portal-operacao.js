/* ============================================================
   PORTAL R2S HOSPEDAGEM — OPERAÇÃO
   Visão geral, quadro de leitos, entrada e saída de hóspede,
   e a gestão da limpeza.
   ============================================================ */
'use strict';

const SIT = {
  livre: { r: 'Livre', k: 'vd' },
  ocupado: { r: 'Ocupado', k: 'oc' },
  limpeza: { r: 'Em limpeza', k: 'am' },
  bloqueado: { r: 'Bloqueado', k: 'vm' },
  reservado: { r: 'Reservado', k: 'az' },
};

function unidadeAtual() {
  const u = Dados.ativos('unidades');
  if (!u.length) return null;
  return Dados.um('unidades', Tela.unidade) || u[0];
}

function seletorUnidade() {
  const lista = Dados.ativos('unidades');
  if (lista.length < 2) return '';
  const u = unidadeAtual();
  return '<div class="seg" role="tablist">' + lista.map((x) =>
    '<button role="tab" data-a="unidade" data-v="' + x.id + '" aria-selected="' + (u && x.id === u.id) + '">'
    + esc(x.cidade) + '</button>').join('') + '</div>';
}

/* ============================================================ visão */

function telaVisao() {
  if (!Dados.ativos('unidades').length) return telaSemNada();

  const g = Dados.contagemGeral();
  const limp = Dados.limpezasAbertas().length;
  const av = Dados.avariasAbertas().length;
  const urg = Dados.avariasAbertas().filter((a) => a.urgente).length;
  const ped = Dados.t('pedidos_insumo').filter((p) => p.status === 'pendente').length;
  const falta = Dados.abaixoDoMinimo();
  const hj = hoje();
  const entradas = Dados.t('estadias').filter((e) => String(e.entrada_em || '').slice(0, 10) === hj);
  const saidas = Dados.t('estadias').filter((e) => String(e.saida_em || '').slice(0, 10) === hj);

  let h = '<div class="wrap">' + cabecalho('Visão geral', porExtenso() + ', ' + horaAgora());
  h += '<div class="grid2">';

  /* ---------------- coluna da esquerda ---------------- */
  h += '<div class="coluna">';
  h += '<section class="card hero">'
    + '<div class="herob"><b class="num">' + g.ocupado + '</b><span>de ' + g.total + ' leitos ocupados</span></div>'
    + barra(g.pct, 'var(--asf)')
    + '<div class="herod">'
    + '<span>' + chip(plural(g.livre, 'livre', 'livres'), 'vd') + '</span>'
    + '<span>' + chip(g.limpeza + ' em limpeza', 'am') + '</span>'
    + '<span>' + chip(plural(g.bloqueado, 'bloqueado', 'bloqueados'), 'vm') + '</span>'
    + '<span>' + chip(plural(g.reservado, 'reservado', 'reservados'), 'az') + '</span>'
    + '</div></section>';

  h += '<section class="card"><div class="ct"><h2>Por unidade</h2></div><div class="rowsep">';
  Dados.ativos('unidades').forEach((u) => {
    const c = Dados.contagem(u.id);
    h += '<div class="linhaun"><div class="lup">' + placa(u, true) + '</div>'
      + '<div class="lub">' + barra(c.pct, 'var(--asf)')
      + '<small class="cap">' + c.ocupado + ' de ' + c.total + ' ocupados, '
      + plural(c.livre, 'livre', 'livres') + '</small></div>'
      + '<b class="num lun">' + c.pct + '%</b>'
      + '<button class="b sm" data-a="irquadro" data-v="' + u.id + '">Ver quadro</button></div>';
  });
  h += '</div></section></div>';

  /* ---------------- coluna da direita ---------------- */
  h += '<div class="coluna">';
  h += '<section class="card"><div class="ct"><h2>Precisa de você</h2></div><div class="rowsep">'
    + linhaAtencao('prancheta', limp, 'limpeza em aberto', 'limpezas em aberto', 'limpeza')
    + linhaAtencao('alerta', av, 'avaria em aberto', 'avarias em aberto', 'avarias',
      urg ? plural(urg, 'urgente', 'urgentes') : '')
    + linhaAtencao('caixa', ped, 'pedido de insumo esperando', 'pedidos de insumo esperando', 'insumos')
    + linhaAtencao('alerta', falta, 'insumo abaixo do mínimo', 'insumos abaixo do mínimo', 'insumos')
    + (limp + av + ped + falta === 0
      ? '<p class="tudocerto">' + ic('ok', 19, 'var(--vd)') + 'Nada pendente. Tudo em ordem.</p>' : '')
    + '</div></section>';

  h += '<section class="card"><div class="ct"><h2>Movimento de hoje</h2></div>';
  if (!entradas.length && !saidas.length) {
    h += '<div class="cc">' + vazio('Nenhum movimento hoje',
      'Entradas e saídas registradas hoje aparecem aqui.') + '</div>';
  } else {
    h += '<div class="rowsep">';
    entradas.concat(saidas).sort((a, b) =>
      String(b.entrada_em || b.saida_em).localeCompare(String(a.entrada_em || a.saida_em))
    ).forEach((e) => {
      const saiu = String(e.saida_em || '').slice(0, 10) === hj;
      const hosp = Dados.um('hospedes', e.hospede_id) || {};
      const ctx = Dados.contexto(e.leito_id) || {};
      h += '<div class="mov"><b class="num movh">' + horaBR(saiu ? e.saida_em : e.entrada_em) + '</b>'
        + '<span class="movi ' + (saiu ? 'sai' : 'ent') + '">' + ic(saiu ? 'sair' : 'entrar', 15) + '</span>'
        + '<div><b>' + (saiu ? 'Saída' : 'Entrada') + ' de ' + esc(hosp.nome || '—') + '</b>'
        + '<small class="cap">' + esc(ctx.rotulo || '') + ', '
        + esc(Dados.nomeDe('empresas', e.empresa_id)) + '</small></div></div>';
    });
    h += '</div>';
  }
  h += '</section></div>';

  return h + '</div></div>';
}

function linhaAtencao(icone, n, um, muitos, tela, extra) {
  if (!n) return '';
  return '<button class="aten" data-a="tela" data-v="' + tela + '">'
    + '<span class="atei">' + ic(icone, 18) + '</span>'
    + '<b class="num">' + n + '</b>'
    + '<span class="atet">' + esc(n === 1 ? um : muitos) + (extra ? ', <b>' + esc(extra) + '</b>' : '') + '</span>'
    + ic('dir', 16, 'var(--tx3)') + '</button>';
}

function telaSemNada() {
  const pode = podeEscrever('unidades');
  return '<div class="wrap">' + cabecalho('Bem-vindo ao portal', 'Ainda não há nada cadastrado.')
    + '<section class="card"><div class="cc">'
    + vazio('O portal está vazio',
      pode ? 'Comece cadastrando as empresas e montando a primeira unidade. São cinco passos, na tela de cadastros.'
        : 'Peça ao administrador para cadastrar as unidades e liberar o seu acesso.',
      pode ? { a: 'tela', v: 'cadastros', r: 'Ir para os cadastros' } : null)
    + '</div></section></div>';
}

/* ============================================================ quadro */

function telaQuadro() {
  const u = unidadeAtual();
  if (!u) return telaSemNada();
  const aptos = Dados.aptosDa(u.id);
  const c = Dados.contagem(u.id);

  let h = '<div class="wrap">' + cabecalho('Quadro de leitos',
    u.nome + ', ' + u.cidade + '. Clique num leito para ver ou mexer.', seletorUnidade());

  if (!aptos.length) {
    return h + '<section class="card"><div class="cc">'
      + vazio('Esta unidade não tem apartamentos',
        'Monte o primeiro apartamento com os quartos e leitos.',
        podeEscrever('apartamentos') ? { a: 'tela', v: 'cadastros', r: 'Ir para os cadastros' } : null)
      + '</div></section></div>';
  }

  h += '<div class="resumoq">'
    + '<span>' + chip(plural(c.ocupado, 'ocupado', 'ocupados'), 'oc') + '</span>'
    + '<span>' + chip(plural(c.livre, 'livre', 'livres'), 'vd') + '</span>'
    + '<span>' + chip(c.limpeza + ' em limpeza', 'am') + '</span>'
    + '<span>' + chip(plural(c.bloqueado, 'bloqueado', 'bloqueados'), 'vm') + '</span>'
    + '<span>' + chip(plural(c.reservado, 'reservado', 'reservados'), 'az') + '</span></div>';

  h += '<div class="aptos">';
  aptos.forEach((ap) => {
    const quartos = Dados.quartosDo(ap.id);
    h += '<section class="aptocard"><div class="aptohead"><b>Apto ' + esc(ap.numero) + '</b>'
      + (ap.exclusivo_empresa_id
        ? '<span class="ccchip"><i style="background:' + esc(Dados.um('empresas', ap.exclusivo_empresa_id).cor || '#5E646B')
          + '"></i>' + esc(Dados.nomeDe('empresas', ap.exclusivo_empresa_id)) + '</span>'
        : '')
      + '</div><div class="quartos">';
    quartos.forEach((q) => {
      h += '<div class="quarto"><span class="qn">Quarto ' + q.numero + '</span><div class="leitos">';
      Dados.leitosDo(q.id).forEach((l) => { h += botaoLeito(l, ap, q); });
      h += '</div></div>';
    });
    if (!quartos.length) h += '<p class="cap" style="padding:8px 0">Sem quartos cadastrados.</p>';
    h += '</div></section>';
  });
  h += '</div>';

  h += '<div class="legenda"><span><i class="lg vd"></i>livre</span><span><i class="lg oc"></i>ocupado</span>'
    + '<span><i class="lg am"></i>em limpeza</span><span><i class="lg vm"></i>bloqueado</span>'
    + '<span><i class="lg az"></i>reservado</span></div>';
  return h + '</div>';
}

function botaoLeito(l, ap, q) {
  const s = SIT[l.situacao] || SIT.livre;
  const est = Dados.estadiaDoLeito(l.id);
  const hosp = est ? Dados.um('hospedes', est.hospede_id) : null;
  const emp = est ? Dados.um('empresas', est.empresa_id) : null;
  return '<button class="leito ' + s.k + '" data-a="leito" data-v="' + l.id + '" '
    + 'title="' + esc((ap ? 'Apto ' + ap.numero + ', ' : '') + 'quarto ' + (q ? q.numero : '') + ', leito ' + l.numero + ' — ' + s.r) + '">'
    + '<span class="ln">' + l.numero + '</span>'
    + (hosp ? '<span class="lh">' + esc(iniciais(hosp.nome)) + '</span>' : '')
    + (emp ? '<i class="lc" style="background:' + esc(emp.cor || '#5E646B') + '"></i>' : '')
    + '</button>';
}

/* ---------------------------------------------- painel do leito */

function janelaLeito(leitoId) {
  const ctx = Dados.contexto(leitoId);
  if (!ctx) return;
  const l = ctx.leito;
  const s = SIT[l.situacao] || SIT.livre;
  const est = Dados.estadiaDoLeito(l.id);
  const hosp = est ? Dados.um('hospedes', est.hospede_id) : null;

  let corpo = '<div class="lpcab">' + chip(s.r, s.k)
    + '<span class="cap">' + esc(ctx.unidade ? ctx.unidade.nome : '') + '</span></div>'
    + '<h3 class="lpt">' + esc(ctx.rotulo) + '</h3>'
    + '<p class="cap">Cama ' + esc(tipoDeCama(l))
    + (l.situacao_desde ? '. Nesta situação desde ' + esc(dataHoraBR(l.situacao_desde)) : '') + '.</p>';

  if (est && hosp) {
    const emp = Dados.um('empresas', est.empresa_id);
    const cc = Dados.um('centros_custo', est.centro_custo_id);
    corpo += '<div class="lpbox"><div class="who">' + av(hosp.nome) + '<div><b>' + esc(hosp.nome) + '</b>'
      + '<small>' + esc(hosp.funcao || '') + (hosp.cpf ? ' · ' + esc(fmtCPF(hosp.cpf)) : '') + '</small></div></div>'
      + '<dl class="lpd">'
      + '<div><dt>Empresa</dt><dd>' + esc(emp ? emp.nome : '—') + '</dd></div>'
      + '<div><dt>Centro de custo</dt><dd>' + esc(cc ? cc.codigo + ' — ' + cc.nome : '—') + '</dd></div>'
      + '<div><dt>Entrada</dt><dd>' + esc(dataHoraBR(est.entrada_em) || dataBR(est.entrada_prevista)) + '</dd></div>'
      + '<div><dt>Saída prevista</dt><dd>' + esc(dataBR(est.saida_prevista) || '—') + '</dd></div>'
      + '<div><dt>Noites até hoje</dt><dd><b class="num">'
      + Math.max(1, diasEntre(String(est.entrada_em || est.entrada_prevista).slice(0, 10), hoje()) + 1) + '</b></dd></div>'
      + '</dl></div>';
  } else if (l.situacao === 'bloqueado' && l.motivo_bloqueio) {
    corpo += '<div class="lpbox vm"><b>Motivo do bloqueio</b><p>' + esc(l.motivo_bloqueio) + '</p></div>';
  }

  const avarias = Dados.avariasAbertas().filter((a) => a.leito_id === l.id || (a.quarto_id === l.quarto_id && !a.leito_id));
  if (avarias.length) {
    corpo += '<div class="lpbox am"><b>' + avarias.length + ' avaria' + (avarias.length > 1 ? 's' : '') + ' em aberto</b><ul class="lpav">';
    avarias.forEach((a) => {
      corpo += '<li>' + (a.urgente ? chip('urgente', 'vm') : '') + esc(a.titulo) + '</li>';
    });
    corpo += '</ul></div>';
  }

  let rodape = '';
  const podeOperar = ['master', 'administrativo', 'operador'].includes(Sessao.papel());
  if (podeOperar) {
    if (l.situacao === 'ocupado' && est) {
      rodape += '<button class="b" data-a="janelaavaria" data-v="' + l.id + '">' + ic('alerta', 16) + 'Registrar avaria</button>'
        + '<button class="b pri" data-a="janelasaida" data-v="' + est.id + '">' + ic('sair', 17) + 'Registrar saída</button>';
    } else if (l.situacao === 'livre') {
      rodape += '<button class="b" data-a="bloquear" data-v="' + l.id + '">Bloquear</button>'
        + '<button class="b pri" data-a="janelaentrada" data-v="' + l.id + '">' + ic('entrar', 17) + 'Registrar entrada</button>';
    } else if (l.situacao === 'limpeza') {
      rodape += '<button class="b pri" data-a="situacao" data-v="' + l.id + ':livre">' + ic('ok', 17) + 'Marcar como livre</button>';
    } else if (l.situacao === 'bloqueado') {
      rodape += '<button class="b pri" data-a="situacao" data-v="' + l.id + ':livre">' + ic('ok', 17) + 'Desbloquear</button>';
    } else if (l.situacao === 'reservado') {
      rodape += '<button class="b" data-a="situacao" data-v="' + l.id + ':livre">Cancelar reserva</button>'
        + '<button class="b pri" data-a="janelaentrada" data-v="' + l.id + '">' + ic('entrar', 17) + 'Registrar entrada</button>';
    }
  }
  Janela.abrir('Leito', corpo, rodape || '<button class="b" data-a="fecharjanela">Fechar</button>', 560);
}

/* ---------------------------------------------------- entrada */

function janelaEntrada(leitoId) {
  const ctx = Dados.contexto(leitoId);
  if (!ctx) return;
  const empresas = Dados.ativos('empresas');
  const hospedes = Dados.ativos('hospedes');
  if (!empresas.length) {
    avisar('Falta cadastrar empresa', 'Sem empresa não dá para saber de quem é a diária.', 'atencao');
    return;
  }
  const ccPadrao = ctx.apto ? ctx.apto.centro_custo_padrao_id : null;
  const empPadrao = ctx.apto && ctx.apto.exclusivo_empresa_id ? ctx.apto.exclusivo_empresa_id : '';

  const corpo = '<p class="lead" style="margin-top:0">' + esc(ctx.rotulo) + ', em ' + esc(ctx.unidade ? ctx.unidade.nome : '') + '.</p>'
    + '<form id="form"><div class="fgrid">'
    + '<div class="fcampo largo"><label for="en_hospede">Hóspede<i class="ob">*</i></label>'
    + '<select id="en_hospede"><option value="">— escolher —</option>'
    + '<option value="novo">+ Cadastrar um hóspede novo</option>'
    + hospedes.map((p) => '<option value="' + p.id + '">' + esc(p.nome) + (p.cpf ? ' — ' + fmtCPF(p.cpf) : '') + '</option>').join('')
    + '</select></div>'
    + '<div class="fcampo"><label for="en_empresa">Empresa<i class="ob">*</i></label>'
    + '<select id="en_empresa"><option value="">—</option>'
    + empresas.map((e) => '<option value="' + e.id + '"' + (e.id === empPadrao ? ' selected' : '') + '>' + esc(e.nome) + '</option>').join('')
    + '</select></div>'
    + '<div class="fcampo"><label for="en_cc">Centro de custo</label>'
    + '<select id="en_cc"><option value="">—</option>'
    + Dados.ativos('centros_custo').map((c) =>
      '<option value="' + c.id + '" data-emp="' + c.empresa_id + '"' + (c.id === ccPadrao ? ' selected' : '') + '>'
      + esc(c.codigo + ' — ' + c.nome) + '</option>').join('')
    + '</select></div>'
    + '<div class="fcampo"><label for="en_entrada">Entrada<i class="ob">*</i></label>'
    + '<input id="en_entrada" type="date" value="' + hoje() + '"></div>'
    + '<div class="fcampo"><label for="en_hora">Hora</label>'
    + '<input id="en_hora" type="time" value="' + horaAgora() + '"></div>'
    + '<div class="fcampo"><label for="en_saida">Saída prevista</label>'
    + '<input id="en_saida" type="date"><small class="fdc">Pode deixar vazio</small></div>'
    + '<div class="fcampo largo"><label for="en_obs">Observação</label><input id="en_obs" type="text"></div>'
    + '</div></form>';

  Janela.abrir('Registrar entrada', corpo,
    '<button class="b" data-a="fecharjanela">Cancelar</button>'
    + '<button class="b pri" data-a="salvarentrada" data-v="' + leitoId + '">' + ic('entrar', 17) + 'Registrar entrada</button>', 640);
}

async function salvarEntrada(leitoId) {
  const hospedeId = $('#en_hospede').value;
  const empresaId = $('#en_empresa').value;
  if (!hospedeId) { avisar('Falta o hóspede', 'Escolha quem vai ocupar o leito.', 'atencao'); return; }
  if (hospedeId === 'novo') {
    Form.abrir('hospedes', { empresa_id: empresaId || null }, (novo) => {
      janelaEntrada(leitoId);
      setTimeout(() => { const s = $('#en_hospede'); if (s && novo) s.value = novo.id; }, 60);
    });
    return;
  }
  if (!empresaId) { avisar('Falta a empresa', 'É por ela que a diária é cobrada.', 'atencao'); return; }
  const dia = $('#en_entrada').value;
  if (!dia) { avisar('Falta a data de entrada', '', 'atencao'); return; }
  const saida = $('#en_saida').value;
  if (saida && saida < dia) { avisar('Datas trocadas', 'A saída prevista está antes da entrada.', 'atencao'); return; }

  const botao = $('[data-a="salvarentrada"]');
  if (botao) { botao.disabled = true; botao.textContent = 'Registrando…'; }
  try {
    const contrato = Dados.contratoDa(empresaId);
    const estadia = await Dados.inserir('estadias', {
      leito_id: leitoId,
      hospede_id: hospedeId,
      empresa_id: empresaId,
      centro_custo_id: $('#en_cc').value || null,
      contrato_id: contrato ? contrato.id : null,
      status: 'ativa',
      entrada_prevista: dia,
      entrada_em: dia + 'T' + ($('#en_hora').value || '12:00') + ':00',
      saida_prevista: saida || null,
      tarifa_aplicada: contrato ? contrato.tarifa_diaria : null,
      registrado_por: Sessao.perfil.id,
      observacoes: ($('#en_obs').value || '').trim() || null,
    });
    await Dados.atualizar('leitos', leitoId, { situacao: 'ocupado', situacao_desde: agoraISO(), motivo_bloqueio: null });
    const ctx = Dados.contexto(leitoId);
    Dados.registrar('Registrou entrada de ' + Dados.nomeDe('hospedes', hospedeId), {
      entidade: 'estadias', entidade_id: estadia.id,
      unidade_id: ctx && ctx.unidade ? ctx.unidade.id : null,
    });
    Janela.fechar();
    avisar('Entrada registrada', Dados.nomeDe('hospedes', hospedeId) + ' em ' + (ctx ? ctx.rotulo : ''), 'ok');
    desenhar();
  } catch (e) {
    if (botao) { botao.disabled = false; botao.innerHTML = ic('entrar', 17) + 'Registrar entrada'; }
    avisar('Não consegui registrar', e.mensagem, 'erro');
  }
}

/* ------------------------------------------------------ saída */

function janelaSaida(estadiaId) {
  const est = Dados.um('estadias', estadiaId);
  if (!est) return;
  const hosp = Dados.um('hospedes', est.hospede_id) || {};
  const ctx = Dados.contexto(est.leito_id) || {};
  const entrada = String(est.entrada_em || est.entrada_prevista || '').slice(0, 10);

  const corpo = '<div class="who" style="margin-bottom:14px">' + av(hosp.nome)
    + '<div><b>' + esc(hosp.nome) + '</b><small>' + esc(ctx.rotulo || '') + '</small></div></div>'
    + '<form id="form"><div class="fgrid">'
    + '<div class="fcampo"><label for="sa_data">Data da saída<i class="ob">*</i></label>'
    + '<input id="sa_data" type="date" value="' + hoje() + '" min="' + entrada + '"></div>'
    + '<div class="fcampo"><label for="sa_hora">Hora</label>'
    + '<input id="sa_hora" type="time" value="' + horaAgora() + '"></div>'
    + '<label class="fcampo fsim largo"><input id="sa_limpeza" type="checkbox" checked>'
    + '<span><b>Abrir limpeza do apartamento</b><small>Entra na lista do celular da equipe</small></span></label>'
    + '<div class="fcampo largo"><label for="sa_obs">Observação</label><input id="sa_obs" type="text"></div>'
    + '</div></form>'
    + '<p class="cap">Entrou em ' + esc(dataBR(entrada)) + '. '
    + 'Serão <b>' + (diasEntre(entrada, hoje()) + 1) + ' diárias</b> pela contagem do contrato.</p>';

  Janela.abrir('Registrar saída', corpo,
    '<button class="b" data-a="fecharjanela">Cancelar</button>'
    + '<button class="b pri" data-a="salvarsaida" data-v="' + estadiaId + '">' + ic('sair', 17) + 'Registrar saída</button>', 560);
}

async function salvarSaida(estadiaId) {
  const est = Dados.um('estadias', estadiaId);
  if (!est) return;
  const dia = $('#sa_data').value;
  if (!dia) { avisar('Falta a data', '', 'atencao'); return; }
  const abrirLimpeza = $('#sa_limpeza').checked;
  const botao = $('[data-a="salvarsaida"]');
  if (botao) { botao.disabled = true; botao.textContent = 'Registrando…'; }
  try {
    const entrada = String(est.entrada_em || est.entrada_prevista || '').slice(0, 10);
    await Dados.atualizar('estadias', estadiaId, {
      status: 'encerrada',
      saida_em: dia + 'T' + ($('#sa_hora').value || '12:00') + ':00',
      saida_prevista: est.saida_prevista || dia,
      diarias: Math.max(1, diasEntre(entrada, dia) + 1),
      encerrado_por: Sessao.perfil.id,
      observacoes: ($('#sa_obs').value || '').trim() || est.observacoes,
    });
    await Dados.atualizar('leitos', est.leito_id, {
      situacao: abrirLimpeza ? 'limpeza' : 'livre', situacao_desde: agoraISO(),
    });
    const ctx = Dados.contexto(est.leito_id);
    if (abrirLimpeza && ctx && ctx.apto) await abrirLimpezaDe(ctx.apto.id, 'saida');
    Dados.registrar('Registrou saída de ' + Dados.nomeDe('hospedes', est.hospede_id), {
      entidade: 'estadias', entidade_id: estadiaId,
      unidade_id: ctx && ctx.unidade ? ctx.unidade.id : null,
    });
    Janela.fechar();
    avisar('Saída registrada', abrirLimpeza ? 'A limpeza entrou na lista da equipe.' : '', 'ok');
    desenhar();
  } catch (e) {
    if (botao) { botao.disabled = false; botao.innerHTML = ic('sair', 17) + 'Registrar saída'; }
    avisar('Não consegui registrar', e.mensagem, 'erro');
  }
}

async function mudarSituacao(leitoId, situacao, motivo) {
  try {
    await Dados.atualizar('leitos', leitoId, {
      situacao: situacao, situacao_desde: agoraISO(),
      motivo_bloqueio: situacao === 'bloqueado' ? (motivo || null) : null,
    });
    const ctx = Dados.contexto(leitoId);
    Dados.registrar('Mudou o leito para ' + situacao, {
      entidade: 'leitos', entidade_id: leitoId,
      unidade_id: ctx && ctx.unidade ? ctx.unidade.id : null,
    });
    Janela.fechar();
    desenhar();
  } catch (e) {
    avisar('Não consegui mudar', e.mensagem, 'erro');
  }
}

function janelaBloquear(leitoId) {
  const ctx = Dados.contexto(leitoId);
  Janela.abrir('Bloquear leito',
    '<p class="lead" style="margin-top:0">' + esc(ctx ? ctx.rotulo : '') + '</p>'
    + '<div class="fcampo"><label for="bl_motivo">Motivo<i class="ob">*</i></label>'
    + '<input id="bl_motivo" type="text" placeholder="Ex.: colchão em troca"></div>',
    '<button class="b" data-a="fecharjanela">Cancelar</button>'
    + '<button class="b per" data-a="confirmarbloqueio" data-v="' + leitoId + '">Bloquear</button>', 480);
}

/* ============================================================ limpeza */

async function abrirLimpezaDe(aptoId, tipo) {
  const modelo = Dados.ativos('checklist_modelo').sort((a, b) => (a.ordem || 0) - (b.ordem || 0));
  const limpeza = await Dados.inserir('limpezas', {
    apartamento_id: aptoId,
    tipo: tipo || 'saida',
    status: 'pendente',
    programada_para: agoraISO(),
    checklist_total: modelo.length,
    checklist_feitos: 0,
  });
  for (const item of modelo) {
    await Dados.inserir('limpeza_itens', {
      limpeza_id: limpeza.id, grupo: item.grupo, descricao: item.descricao, ordem: item.ordem || 0,
    });
  }
  return limpeza;
}

function telaLimpeza() {
  const u = unidadeAtual();
  if (!u) return telaSemNada();
  const abertas = Dados.limpezasAbertas(u.id);
  const feitas = Dados.t('limpezas').filter((l) => {
    if (l.status !== 'concluida') return false;
    const un = Dados.unidadeDoApto(l.apartamento_id);
    return un && un.id === u.id;
  }).slice(0, 20);

  let h = '<div class="wrap">' + cabecalho('Limpeza',
    'O que a equipe tem para fazer e o que já ficou pronto.',
    seletorUnidade()
    + (podeEscrever('unidades') ? '<button class="b pri sm" data-a="novalimpeza">' + ic('mais', 16) + 'Abrir limpeza</button>' : ''));

  h += '<section class="card"><div class="ct"><h2>Em aberto</h2>'
    + '<b class="num ctn">' + abertas.length + '</b></div>';
  if (!abertas.length) {
    h += '<div class="cc">' + vazio('Nenhuma limpeza em aberto',
      'Toda saída de hóspede abre uma limpeza automaticamente. Também dá para abrir uma à mão.') + '</div>';
  } else {
    h += '<div class="rowsep">';
    abertas.forEach((l) => { h += linhaLimpeza(l); });
    h += '</div>';
  }
  h += '</section>';

  if (feitas.length) {
    h += '<section class="card"><div class="ct"><h2>Concluídas</h2></div><div class="rowsep">';
    feitas.forEach((l) => { h += linhaLimpeza(l, true); });
    h += '</div></section>';
  }
  return h + '</div>';
}

function linhaLimpeza(l, concluida) {
  const ap = Dados.um('apartamentos', l.apartamento_id);
  const resp = l.responsavel_id ? Dados.um('perfis', l.responsavel_id) : null;
  const itens = Dados.itensDaLimpeza(l.id);
  const feitos = itens.filter((i) => i.feito).length;
  const pct = itens.length ? Math.round((feitos / itens.length) * 100) : 0;
  const kst = { pendente: 'am', andamento: 'az', concluida: 'vd' }[l.status] || '';
  return '<button class="linhalimp" data-a="verlimpeza" data-v="' + l.id + '">'
    + '<div class="llp"><b>Apto ' + esc(ap ? ap.numero : '—') + '</b>'
    + chip({ pendente: 'Pendente', andamento: 'Em andamento', concluida: 'Concluída' }[l.status] || l.status, kst)
    + (l.prioridade ? chip('prioridade', 'vm') : '') + '</div>'
    + '<div class="llb">' + barra(pct, concluida ? 'var(--vd)' : 'var(--az)')
    + '<small class="cap">' + feitos + ' de ' + itens.length + ' itens'
    + (l.fotos_antes || l.fotos_depois ? ', ' + (l.fotos_antes + l.fotos_depois) + ' fotos' : '')
    + (l.selfie_epi_url ? ', selfie com EPI' : '') + '</small></div>'
    + '<div class="llr">' + (resp ? av(resp.apelido || resp.nome, 'sm') : '<span class="cap">sem responsável</span>')
    + '<small class="cap">' + esc(concluida ? dataHoraBR(l.finalizada_em) : (l.iniciada_em ? 'desde ' + horaBR(l.iniciada_em) : dataBR(l.programada_para))) + '</small>'
    + '</div>' + ic('dir', 17, 'var(--tx3)') + '</button>';
}

function janelaNovaLimpeza() {
  const u = unidadeAtual();
  const aptos = Dados.aptosDa(u.id);
  if (!aptos.length) { avisar('Sem apartamentos', 'Cadastre os apartamentos desta unidade antes.', 'atencao'); return; }
  const camareiras = Dados.ativos('perfis').filter((p) => p.papel === 'camareira');
  Janela.abrir('Abrir limpeza',
    '<form id="form"><div class="fgrid">'
    + '<div class="fcampo"><label for="nl_apto">Apartamento<i class="ob">*</i></label><select id="nl_apto">'
    + aptos.map((a) => '<option value="' + a.id + '">Apto ' + esc(a.numero) + '</option>').join('') + '</select></div>'
    + '<div class="fcampo"><label for="nl_tipo">Tipo</label><select id="nl_tipo">'
    + '<option value="saida">Saída de hóspede</option><option value="semanal">Semanal</option>'
    + '<option value="extra">Extra</option><option value="vistoria">Vistoria</option></select></div>'
    + '<div class="fcampo"><label for="nl_resp">Responsável</label><select id="nl_resp"><option value="">Qualquer uma da equipe</option>'
    + camareiras.map((p) => '<option value="' + p.id + '">' + esc(p.apelido || p.nome) + '</option>').join('') + '</select></div>'
    + '<label class="fcampo fsim"><input id="nl_pri" type="checkbox"><span><b>Prioridade</b>'
    + '<small>Vai para o topo da lista no celular</small></span></label>'
    + '</div></form>',
    '<button class="b" data-a="fecharjanela">Cancelar</button>'
    + '<button class="b pri" data-a="salvarlimpeza">' + ic('ok', 17) + 'Abrir</button>', 560);
}

async function salvarNovaLimpeza() {
  const aptoId = $('#nl_apto').value;
  const botao = $('[data-a="salvarlimpeza"]');
  if (botao) { botao.disabled = true; botao.textContent = 'Abrindo…'; }
  try {
    const l = await abrirLimpezaDe(aptoId, $('#nl_tipo').value);
    const extra = {};
    if ($('#nl_resp').value) extra.responsavel_id = $('#nl_resp').value;
    if ($('#nl_pri').checked) extra.prioridade = true;
    if (Object.keys(extra).length) await Dados.atualizar('limpezas', l.id, extra);
    const ap = Dados.um('apartamentos', aptoId);
    Dados.registrar('Abriu limpeza do apto ' + (ap ? ap.numero : ''), { entidade: 'limpezas', entidade_id: l.id });
    Janela.fechar();
    avisar('Limpeza aberta', 'Já aparece na lista do celular da equipe.', 'ok');
    desenhar();
  } catch (e) {
    if (botao) { botao.disabled = false; botao.textContent = 'Abrir'; }
    avisar('Não consegui abrir', e.mensagem, 'erro');
  }
}

function janelaLimpeza(limpezaId) {
  const l = Dados.um('limpezas', limpezaId);
  if (!l) return;
  const ap = Dados.um('apartamentos', l.apartamento_id);
  const un = Dados.unidadeDoApto(l.apartamento_id);
  const resp = l.responsavel_id ? Dados.um('perfis', l.responsavel_id) : null;
  const itens = Dados.itensDaLimpeza(l.id);
  const fotos = Dados.t('fotos').filter((f) => f.limpeza_id === l.id);

  let corpo = '<div class="lpcab">'
    + chip({ pendente: 'Pendente', andamento: 'Em andamento', concluida: 'Concluída' }[l.status] || l.status,
      { pendente: 'am', andamento: 'az', concluida: 'vd' }[l.status])
    + '<span class="cap">' + esc(un ? un.nome : '') + '</span></div>'
    + '<h3 class="lpt">Apto ' + esc(ap ? ap.numero : '—') + '</h3>'
    + '<dl class="lpd">'
    + '<div><dt>Responsável</dt><dd>' + esc(resp ? (resp.apelido || resp.nome) : 'ainda sem') + '</dd></div>'
    + '<div><dt>Começou</dt><dd>' + (esc(dataHoraBR(l.iniciada_em)) || '—') + '</dd></div>'
    + '<div><dt>Terminou</dt><dd>' + (esc(dataHoraBR(l.finalizada_em)) || '—') + '</dd></div>'
    + '<div><dt>Durou</dt><dd>' + (l.duracao_minutos ? l.duracao_minutos + ' min' : '—') + '</dd></div>'
    + '<div><dt>Chegada conferida</dt><dd>' + (l.local_conferido ? ic('ok', 15, 'var(--vd)') + ' sim' : 'não') + '</dd></div>'
    + '<div><dt>Selfie com EPI</dt><dd>' + (l.selfie_epi_url ? ic('ok', 15, 'var(--vd)') + ' ' + horaBR(l.selfie_epi_em) : 'não') + '</dd></div>'
    + '</dl>';

  if (itens.length) {
    const grupos = {};
    itens.forEach((i) => { (grupos[i.grupo] = grupos[i.grupo] || []).push(i); });
    corpo += '<div class="lpbox"><b>Checklist</b>';
    Object.keys(grupos).forEach((g) => {
      corpo += '<p class="lpg">' + esc(g) + '</p><ul class="lpck">';
      grupos[g].forEach((i) => {
        corpo += '<li class="' + (i.feito ? 'ok' : '') + '">' + ic(i.feito ? 'ok' : 'x', 14, i.feito ? 'var(--vd)' : 'var(--ond2)')
          + esc(i.descricao) + '</li>';
      });
      corpo += '</ul>';
    });
    corpo += '</div>';
  }

  if (fotos.length) {
    corpo += '<div class="lpbox"><b>' + fotos.length + ' fotos</b><div class="lpfotos">';
    fotos.forEach((f) => {
      corpo += '<a href="' + esc(Fotos.url(f.url)) + '" target="_blank" rel="noopener" class="lpf">'
        + '<img src="' + esc(Fotos.url(f.url)) + '" alt="' + esc(f.comodo || f.momento) + '" loading="lazy">'
        + '<span>' + esc(f.comodo || ({ selfie_epi: 'Selfie com EPI', antes: 'Antes', depois: 'Depois' }[f.momento] || f.momento)) + '</span></a>';
    });
    corpo += '</div></div>';
  }

  let rodape = '<button class="b" data-a="fecharjanela">Fechar</button>';
  if (l.status !== 'concluida' && ['master', 'administrativo'].includes(Sessao.papel())) {
    rodape = '<button class="b" data-a="cancelarlimpeza" data-v="' + l.id + '">Cancelar limpeza</button>' + rodape;
  }
  Janela.abrir('Limpeza', corpo, rodape, 620);
}
