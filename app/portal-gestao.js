/* ============================================================
   PORTAL R2S HOSPEDAGEM — GESTÃO
   Avarias, insumos, medição quinzenal e registro de atividades.
   Valores só aparecem para quem o banco deixa ver.
   ============================================================ */
'use strict';

const CATEGORIAS_AVARIA = ['Vidro ou janela', 'Hidráulica', 'Elétrica', 'Mobília',
  'Colchão ou enxoval', 'Eletrodoméstico', 'Pintura ou parede', 'Porta ou fechadura', 'Outro'];

const ST_AVARIA = {
  aberta: { r: 'Aberta', k: 'am' },
  orcamento: { r: 'Em orçamento', k: 'az' },
  em_reparo: { r: 'Em reparo', k: 'az' },
  resolvida: { r: 'Resolvida', k: 'vd' },
  cancelada: { r: 'Cancelada', k: '' },
};

/* ============================================================ avarias */

function telaAvarias() {
  if (!Dados.ativos('unidades').length) return telaSemNada();
  const u = unidadeAtual();
  const todas = Dados.t('avarias').filter((a) => {
    const un = Dados.unidadeDoApto(a.apartamento_id);
    return !u || (un && un.id === u.id);
  });
  const abertas = todas.filter((a) => a.status !== 'resolvida' && a.status !== 'cancelada');
  const urgentes = abertas.filter((a) => a.urgente);
  const resolvidas = todas.filter((a) => a.status === 'resolvida').slice(0, 20);

  let h = '<div class="wrap">' + cabecalho('Avarias',
    'O que quebrou, quem avisou e em que pé está o conserto.',
    seletorUnidade()
    + '<button class="b pri sm" data-a="janelaavaria">' + ic('mais', 16) + 'Registrar avaria</button>');

  if (urgentes.length) {
    h += '<section class="card urg"><div class="ct"><h2>' + ic('alerta', 19, 'var(--vm)')
      + 'Urgente para a manutenção</h2><b class="num ctn">' + urgentes.length + '</b></div><div class="rowsep">';
    urgentes.forEach((a) => { h += linhaAvaria(a); });
    h += '</div></section>';
  }

  h += '<section class="card"><div class="ct"><h2>Em aberto</h2><b class="num ctn">' + abertas.length + '</b></div>';
  if (!abertas.length) {
    h += '<div class="cc">' + vazio('Nenhuma avaria em aberto',
      'A equipe registra as avarias pelo celular, durante a limpeza. Aqui dá para registrar à mão também.') + '</div>';
  } else {
    h += '<div class="rowsep">';
    abertas.filter((a) => !a.urgente).concat(urgentes.length ? [] : []).forEach((a) => { h += linhaAvaria(a); });
    if (urgentes.length && abertas.length === urgentes.length) h += '<p class="cap" style="padding:10px 0">Todas as avarias abertas estão acima, como urgentes.</p>';
    h += '</div>';
  }
  h += '</section>';

  if (resolvidas.length) {
    h += '<section class="card"><div class="ct"><h2>Resolvidas</h2></div><div class="rowsep">';
    resolvidas.forEach((a) => { h += linhaAvaria(a, true); });
    h += '</div></section>';
  }
  return h + '</div>';
}

function linhaAvaria(a, resolvida) {
  const ap = Dados.um('apartamentos', a.apartamento_id);
  const st = ST_AVARIA[a.status] || ST_AVARIA.aberta;
  const quem = a.registrado_por ? Dados.um('perfis', a.registrado_por) : null;
  return '<button class="linhaav" data-a="veravaria" data-v="' + a.id + '">'
    + '<span class="avg g' + ({ baixa: 1, media: 2, alta: 3 }[a.gravidade] || 2) + '" title="Gravidade ' + esc(a.gravidade) + '"></span>'
    + '<div class="avt"><b>' + esc(a.titulo) + '</b>'
    + '<small class="cap">Apto ' + esc(ap ? ap.numero : '—') + ' · ' + esc(a.categoria)
    + ' · ' + esc(dataBR(a.registrada_em)) + (quem ? ' por ' + esc(quem.apelido || quem.nome) : '') + '</small></div>'
    + '<div class="avc">' + (a.urgente && !resolvida ? chip('urgente', 'vm') : '') + chip(st.r, st.k) + '</div>'
    + (a.valor_orcamento && Sessao.veValores() ? '<b class="num avv">' + brl(a.valor_orcamento) + '</b>' : '')
    + ic('dir', 17, 'var(--tx3)') + '</button>';
}

function janelaAvaria(leitoId) {
  const ctx = leitoId ? Dados.contexto(leitoId) : null;
  const aptos = [];
  Dados.ativos('unidades').forEach((u) => {
    Dados.aptosDa(u.id).forEach((a) => aptos.push([a.id, u.cidade + ' · Apto ' + a.numero]));
  });
  if (!aptos.length) { avisar('Sem apartamentos', 'Cadastre a estrutura da unidade antes.', 'atencao'); return; }

  const corpo = '<form id="form"><div class="fgrid">'
    + '<div class="fcampo largo"><label for="av_apto">Apartamento<i class="ob">*</i></label><select id="av_apto">'
    + aptos.map(([id, r]) => '<option value="' + id + '"' + (ctx && ctx.apto && ctx.apto.id === id ? ' selected' : '') + '>'
      + esc(r) + '</option>').join('') + '</select></div>'
    + '<div class="fcampo"><label for="av_cat">Categoria<i class="ob">*</i></label><select id="av_cat">'
    + CATEGORIAS_AVARIA.map((c) => '<option value="' + esc(c) + '">' + esc(c) + '</option>').join('') + '</select></div>'
    + '<div class="fcampo"><label for="av_grav">Gravidade</label><select id="av_grav">'
    + '<option value="baixa">Baixa, dá para esperar</option>'
    + '<option value="media" selected>Média</option>'
    + '<option value="alta">Alta, atrapalha o uso</option></select></div>'
    + '<div class="fcampo largo"><label for="av_tit">O que houve<i class="ob">*</i></label>'
    + '<input id="av_tit" type="text" placeholder="Ex.: vidro da janela trincado"></div>'
    + '<div class="fcampo largo"><label for="av_desc">Detalhes</label><textarea id="av_desc" rows="3"></textarea></div>'
    + '<label class="fcampo fsim largo"><input id="av_urg" type="checkbox">'
    + '<span><b>Aplicar urgência na avaria</b>'
    + '<small>A manutenção é avisada e a avaria vai para o topo da lista</small></span></label>'
    + '<label class="fcampo fsim largo"><input id="av_cob" type="checkbox">'
    + '<span><b>Cobrável da empresa</b><small>Entra no boletim da quinzena</small></span></label>'
    + '</div></form>';

  Janela.abrir('Registrar avaria', corpo,
    '<button class="b" data-a="fecharjanela">Cancelar</button>'
    + '<button class="b pri" data-a="salvaravaria"' + (leitoId ? ' data-v="' + leitoId + '"' : '') + '>'
    + ic('ok', 17) + 'Registrar</button>', 620);
}

async function salvarAvaria(leitoId) {
  const titulo = ($('#av_tit').value || '').trim();
  if (!titulo) { avisar('Falta dizer o que houve', '', 'atencao'); return; }
  const botao = $('[data-a="salvaravaria"]');
  if (botao) { botao.disabled = true; botao.textContent = 'Registrando…'; }
  try {
    const urgente = $('#av_urg').checked;
    const ctx = leitoId ? Dados.contexto(leitoId) : null;
    const a = await Dados.inserir('avarias', {
      apartamento_id: $('#av_apto').value,
      quarto_id: ctx && ctx.quarto ? ctx.quarto.id : null,
      leito_id: leitoId || null,
      categoria: $('#av_cat').value,
      titulo: titulo,
      descricao: ($('#av_desc').value || '').trim() || null,
      gravidade: $('#av_grav').value,
      urgente: urgente,
      status: 'aberta',
      cobravel: $('#av_cob').checked,
      registrado_por: Sessao.perfil.id,
      registrada_em: agoraISO(),
      manutencao_avisada_em: urgente ? agoraISO() : null,
    });
    await Dados.inserir('avaria_eventos', {
      avaria_id: a.id, tipo: 'registrada', descricao: titulo, por: Sessao.perfil.id,
    });
    if (urgente) {
      await Dados.inserir('avaria_eventos', {
        avaria_id: a.id, tipo: 'avisada', descricao: 'Urgência aplicada: manutenção avisada', por: Sessao.perfil.id,
      });
    }
    Dados.registrar('Registrou avaria: ' + titulo, { entidade: 'avarias', entidade_id: a.id });
    Janela.fechar();
    avisar('Avaria registrada', urgente ? 'A manutenção foi avisada da urgência.' : '', 'ok');
    desenhar();
  } catch (e) {
    if (botao) { botao.disabled = false; botao.innerHTML = ic('ok', 17) + 'Registrar'; }
    avisar('Não consegui registrar', e.mensagem, 'erro');
  }
}

function janelaVerAvaria(id) {
  const a = Dados.um('avarias', id);
  if (!a) return;
  const ap = Dados.um('apartamentos', a.apartamento_id);
  const un = Dados.unidadeDoApto(a.apartamento_id);
  const st = ST_AVARIA[a.status] || ST_AVARIA.aberta;
  const eventos = Dados.t('avaria_eventos').filter((e) => e.avaria_id === id)
    .sort((x, y) => String(x.em).localeCompare(String(y.em)));

  let corpo = '<div class="lpcab">' + chip(st.r, st.k)
    + (a.urgente && a.status !== 'resolvida' ? chip('urgente', 'vm') : '')
    + '<span class="cap">' + esc(un ? un.nome : '') + ', Apto ' + esc(ap ? ap.numero : '') + '</span></div>'
    + '<h3 class="lpt">' + esc(a.titulo) + '</h3>'
    + (a.descricao ? '<p class="lead">' + esc(a.descricao) + '</p>' : '')
    + '<dl class="lpd">'
    + '<div><dt>Categoria</dt><dd>' + esc(a.categoria) + '</dd></div>'
    + '<div><dt>Gravidade</dt><dd>' + esc(a.gravidade) + '</dd></div>'
    + '<div><dt>Registrada</dt><dd>' + esc(dataHoraBR(a.registrada_em)) + '</dd></div>'
    + '<div><dt>Cobrável</dt><dd>' + (a.cobravel ? 'sim' : 'não') + '</dd></div>'
    + (Sessao.veValores()
      ? '<div><dt>Orçamento</dt><dd>' + (a.valor_orcamento ? brl(a.valor_orcamento) : '—') + '</dd></div>'
        + '<div><dt>Cobrado</dt><dd>' + (a.valor_cobrado ? brl(a.valor_cobrado) : '—') + '</dd></div>'
      : '')
    + '</dl>';

  if (a.foto_url) {
    corpo += '<a class="lpf solo" href="' + esc(Fotos.url(a.foto_url)) + '" target="_blank" rel="noopener">'
      + '<img src="' + esc(Fotos.url(a.foto_url)) + '" alt="Foto da avaria" loading="lazy"></a>';
  }

  if (eventos.length) {
    corpo += '<div class="lpbox"><b>Andamento</b><ol class="lplinha">';
    eventos.forEach((e) => {
      const quem = e.por ? Dados.um('perfis', e.por) : null;
      corpo += '<li><span class="lpdot"></span><div><b>' + esc(e.descricao || e.tipo) + '</b>'
        + '<small class="cap">' + esc(dataHoraBR(e.em)) + (quem ? ' · ' + esc(quem.apelido || quem.nome) : '') + '</small></div></li>';
    });
    corpo += '</ol></div>';
  }

  let rodape = '<button class="b" data-a="fecharjanela">Fechar</button>';
  const podeMexer = ['master', 'administrativo', 'manutencao'].includes(Sessao.papel());
  if (podeMexer && a.status !== 'resolvida') {
    if (!a.urgente) rodape = '<button class="b" data-a="urgir" data-v="' + a.id + '">' + ic('alerta', 16) + 'Aplicar urgência</button>' + rodape;
    rodape = '<button class="b pri" data-a="resolveravaria" data-v="' + a.id + '">' + ic('ok', 17) + 'Marcar resolvida</button>' + rodape;
  }
  Janela.abrir('Avaria', corpo, rodape, 620);
}

async function aplicarUrgencia(id) {
  try {
    await Dados.atualizar('avarias', id, { urgente: true, manutencao_avisada_em: agoraISO() });
    await Dados.inserir('avaria_eventos', {
      avaria_id: id, tipo: 'avisada', descricao: 'Urgência aplicada: manutenção avisada', por: Sessao.perfil.id,
    });
    Dados.registrar('Aplicou urgência numa avaria', { entidade: 'avarias', entidade_id: id });
    avisar('Urgência aplicada', 'A manutenção foi avisada.', 'ok');
    Janela.fechar(); desenhar();
  } catch (e) { avisar('Não consegui', e.mensagem, 'erro'); }
}

function janelaResolver(id) {
  const a = Dados.um('avarias', id);
  Janela.abrir('Marcar como resolvida',
    '<p class="lead" style="margin-top:0">' + esc(a.titulo) + '</p>'
    + '<form id="form"><div class="fgrid">'
    + '<div class="fcampo largo"><label for="rv_desc">O que foi feito</label><input id="rv_desc" type="text"></div>'
    + '<div class="fcampo"><label for="rv_forn">Quem consertou</label><input id="rv_forn" type="text" value="' + esc(a.fornecedor || '') + '"></div>'
    + (Sessao.veValores()
      ? '<div class="fcampo"><label for="rv_valor">Valor gasto</label><input id="rv_valor" type="text" inputmode="numeric"></div>'
      : '')
    + '</div></form>',
    '<button class="b" data-a="fecharjanela">Cancelar</button>'
    + '<button class="b pri" data-a="confirmarresolver" data-v="' + id + '">' + ic('ok', 17) + 'Resolvida</button>', 560);
}

async function confirmarResolver(id) {
  try {
    const valorEl = $('#rv_valor');
    const campos = {
      status: 'resolvida', urgente: false, resolvida_em: agoraISO(), resolvido_por: Sessao.perfil.id,
      fornecedor: ($('#rv_forn').value || '').trim() || null,
    };
    if (valorEl && valorEl.value.trim()) {
      campos.valor_cobrado = Number(valorEl.value.replace(/\./g, '').replace(',', '.'));
    }
    await Dados.atualizar('avarias', id, campos);
    await Dados.inserir('avaria_eventos', {
      avaria_id: id, tipo: 'resolvida',
      descricao: ($('#rv_desc').value || '').trim() || 'Avaria resolvida',
      valor: campos.valor_cobrado || null, por: Sessao.perfil.id,
    });
    Dados.registrar('Resolveu uma avaria', { entidade: 'avarias', entidade_id: id });
    Janela.fechar();
    avisar('Avaria resolvida', '', 'ok');
    desenhar();
  } catch (e) { avisar('Não consegui', e.mensagem, 'erro'); }
}

/* ============================================================ insumos */

function telaInsumos() {
  const u = unidadeAtual();
  if (!u) return telaSemNada();
  const insumos = Dados.ativos('insumos');
  const pedidos = Dados.t('pedidos_insumo').filter((p) => p.unidade_id === u.id);
  const pendentes = pedidos.filter((p) => p.status === 'pendente');

  let h = '<div class="wrap">' + cabecalho('Insumos',
    'Estoque de cada unidade e os pedidos que a equipe manda pelo celular.',
    seletorUnidade());

  if (!insumos.length) {
    return h + '<section class="card"><div class="cc">'
      + vazio('Nenhum insumo cadastrado',
        'Cadastre os produtos de limpeza, descartáveis e EPI para a equipe poder pedir.',
        podeEscrever('insumos') ? { a: 'cadastroir', v: 'insumos', r: 'Cadastrar insumos' } : null)
      + '</div></section></div>';
  }

  /* pedidos */
  h += '<section class="card"><div class="ct"><h2>Pedidos</h2>'
    + (pendentes.length ? '<b class="num ctn am">' + pendentes.length + ' esperando</b>' : '') + '</div>';
  if (!pedidos.length) {
    h += '<div class="cc">' + vazio('Nenhum pedido ainda',
      'A equipe faz o pedido pelo celular, na aba Insumos do app.') + '</div>';
  } else {
    h += '<div class="rowsep">';
    pedidos.slice(0, 20).forEach((p) => {
      const itens = Dados.itensDoPedido(p.id);
      const quem = p.solicitante_id ? Dados.um('perfis', p.solicitante_id) : null;
      const kst = { pendente: 'am', aprovado: 'az', comprado: 'az', entregue: 'vd', recusado: 'vm' }[p.status] || '';
      h += '<div class="pedido"><div class="pedc">'
        + chip({ pendente: 'Esperando', aprovado: 'Aprovado', comprado: 'Comprado', entregue: 'Entregue', recusado: 'Recusado' }[p.status] || p.status, kst)
        + '<small class="cap">' + esc(dataHoraBR(p.criado_em)) + (quem ? ' · ' + esc(quem.apelido || quem.nome) : '') + '</small></div>'
        + '<ul class="pedi">';
      itens.forEach((i) => {
        const ins = Dados.um('insumos', i.insumo_id);
        h += '<li><b class="num">' + num(i.quantidade, 0) + '</b> ' + esc(ins ? ins.nome : '—')
          + ' <small class="cap">' + esc(ins ? ins.unidade_medida : '') + '</small></li>';
      });
      h += '</ul>';
      if (p.status === 'pendente' && Sessao.eGestao()) {
        h += '<div class="pedb"><button class="b sm" data-a="pedido" data-v="' + p.id + ':recusado">Recusar</button>'
          + '<button class="b sm pri" data-a="pedido" data-v="' + p.id + ':aprovado">Aprovar</button></div>';
      } else if (p.status === 'aprovado' && Sessao.eGestao()) {
        h += '<div class="pedb"><button class="b sm pri" data-a="pedido" data-v="' + p.id + ':entregue">Marcar entregue</button></div>';
      }
      h += '</div>';
    });
    h += '</div>';
  }
  h += '</section>';

  /* estoque */
  h += '<section class="card"><div class="ct"><h2>Estoque em ' + esc(u.cidade) + '</h2>'
    + (Sessao.eGestao() ? '<button class="b sm" data-a="ajustarestoque">' + ic('editar', 15) + 'Ajustar</button>' : '') + '</div>'
    + '<div class="tbl"><table><thead><tr><th>Insumo</th><th class="r">Saldo</th><th class="r">Mínimo</th>'
    + '<th>Situação</th>' + (Sessao.veValores() ? '<th class="r">Valor em estoque</th>' : '') + '</tr></thead><tbody>';
  insumos.forEach((i) => {
    const linha = Dados.linhaEstoque(u.id, i.id);
    const saldo = linha ? Number(linha.saldo) : 0;
    const minimo = linha ? Number(linha.minimo) : 0;
    const falta = minimo > 0 && saldo <= minimo;
    h += '<tr><td><b>' + esc(i.nome) + '</b><br><small class="cap">' + esc(i.categoria || '') + '</small></td>'
      + '<td class="r num"><b>' + num(saldo, 0) + '</b> <small class="cap">' + esc(i.unidade_medida) + '</small></td>'
      + '<td class="r num cap">' + (minimo || '—') + '</td>'
      + '<td>' + (falta ? chip('repor', 'vm') : saldo ? chip('ok', 'vd') : chip('sem saldo', 'am')) + '</td>'
      + (Sessao.veValores() ? '<td class="r num">' + brl(saldo * Number(i.custo_unitario || 0)) + '</td>' : '')
      + '</tr>';
  });
  return h + '</tbody></table></div></section></div>';
}

async function moverPedido(id, status) {
  try {
    const campos = { status: status };
    if (status === 'aprovado') { campos.aprovado_por = Sessao.perfil.id; campos.aprovado_em = agoraISO(); }
    if (status === 'entregue') { campos.entregue_em = agoraISO(); campos.recebido_por = Sessao.perfil.id; }
    await Dados.atualizar('pedidos_insumo', id, campos);
    if (status === 'entregue') {
      const p = Dados.um('pedidos_insumo', id);
      for (const i of Dados.itensDoPedido(id)) {
        await Dados.inserir('estoque_movimentos', {
          unidade_id: p.unidade_id, insumo_id: i.insumo_id, tipo: 'entrada',
          quantidade: i.quantidade, pedido_id: id, por: Sessao.perfil.id,
        });
      }
      await Dados.recarregarTabela('estoque');
    }
    Dados.registrar('Mudou um pedido de insumo para ' + status, { entidade: 'pedidos_insumo', entidade_id: id });
    avisar('Pedido ' + status, '', 'ok');
    desenhar();
  } catch (e) { avisar('Não consegui', e.mensagem, 'erro'); }
}

function janelaAjustarEstoque() {
  const u = unidadeAtual();
  const insumos = Dados.ativos('insumos');
  let corpo = '<p class="lead" style="margin-top:0">Contagem do estoque em ' + esc(u.nome)
    + '. O que você digitar vira o saldo atual.</p><form id="form"><div class="tbl"><table>'
    + '<thead><tr><th>Insumo</th><th class="r">Saldo</th><th class="r">Mínimo</th></tr></thead><tbody>';
  insumos.forEach((i) => {
    const l = Dados.linhaEstoque(u.id, i.id);
    corpo += '<tr><td>' + esc(i.nome) + '<br><small class="cap">' + esc(i.unidade_medida) + '</small></td>'
      + '<td class="r"><input class="mini" id="es_' + i.id + '" type="text" inputmode="numeric" value="'
      + (l ? num(l.saldo, 0) : '0') + '"></td>'
      + '<td class="r"><input class="mini" id="mn_' + i.id + '" type="text" inputmode="numeric" value="'
      + (l ? num(l.minimo, 0) : '0') + '"></td></tr>';
  });
  corpo += '</tbody></table></div></form>';
  Janela.abrir('Ajustar estoque', corpo,
    '<button class="b" data-a="fecharjanela">Cancelar</button>'
    + '<button class="b pri" data-a="salvarestoque">' + ic('ok', 17) + 'Salvar contagem</button>', 620);
}

async function salvarEstoque() {
  const u = unidadeAtual();
  const botao = $('[data-a="salvarestoque"]');
  if (botao) { botao.disabled = true; botao.textContent = 'Salvando…'; }
  try {
    for (const i of Dados.ativos('insumos')) {
      const saldo = Number(($('#es_' + i.id).value || '0').replace(/\./g, '').replace(',', '.')) || 0;
      const minimo = Number(($('#mn_' + i.id).value || '0').replace(/\./g, '').replace(',', '.')) || 0;
      const linha = Dados.linhaEstoque(u.id, i.id);
      if (linha) {
        await Dados.atualizar('estoque', linha.id, {
          saldo: saldo, minimo: minimo, contado_em: agoraISO(), contado_por: Sessao.perfil.id,
        });
      } else {
        await Dados.inserir('estoque', {
          unidade_id: u.id, insumo_id: i.id, saldo: saldo, minimo: minimo,
          contado_em: agoraISO(), contado_por: Sessao.perfil.id,
        });
      }
    }
    Dados.registrar('Fez a contagem do estoque', { unidade_id: u.id });
    Janela.fechar();
    avisar('Contagem salva', '', 'ok');
    desenhar();
  } catch (e) {
    if (botao) { botao.disabled = false; botao.textContent = 'Salvar contagem'; }
    avisar('Não consegui salvar', e.mensagem, 'erro');
  }
}

/* ============================================================ medição */

function telaMedicao() {
  if (!Sessao.veValores()) {
    return '<div class="wrap">' + cabecalho('Medição quinzenal', '')
      + '<section class="card"><div class="cc"><div class="nada">' + ic('cadeado', 34, 'var(--ond2)', 1.4)
      + '<b>Valores são só do master</b><p>O seu perfil não vê tarifas nem faturamento. '
      + 'Essa regra está no banco de dados, não só nesta tela.</p></div></div></section></div>';
  }
  const empresas = Dados.ativos('empresas');
  if (!empresas.length) return telaSemNada();

  const hj = hoje().split('-');          /* hoje em Brasília */
  const ano = Tela.ano || Number(hj[0]);
  const mes = Tela.mes || Number(hj[1]);
  const q = Dados.quinzenas(ano, mes, 15);
  const qi = Tela.quinzena === undefined ? (Number(hj[2]) > 15 ? 1 : 0) : Tela.quinzena;
  const periodo = q[qi];

  let h = '<div class="wrap">' + cabecalho('Medição quinzenal',
    'As diárias de cada empresa no período, do jeito que vão para o boletim.',
    '<div class="seg">'
    + q.map((x, i) => '<button data-a="quinzena" data-v="' + i + '" aria-selected="' + (i === qi) + '">'
      + x.rotulo + '</button>').join('')
    + '</div>'
    + '<div class="seg"><button data-a="mes" data-v="-1">' + ic('esq', 15) + '</button>'
    + '<span class="segl">' + MESES[mes - 1] + ' de ' + ano + '</span>'
    + '<button data-a="mes" data-v="1">' + ic('dir', 15) + '</button></div>');

  h += '<p class="lead">De <b>' + dataBR(periodo.de) + '</b> a <b>' + dataBR(periodo.ate) + '</b>.</p>';

  let totalGeral = 0;
  let algum = false;
  empresas.forEach((e) => {
    const m = Dados.medicao(e.id, null, periodo.de, periodo.ate);
    if (!m.itens.length && !m.avarias.length) return;
    algum = true;
    totalGeral += m.valor_total;
    h += '<section class="card"><div class="ct"><div style="display:flex;align-items:center;gap:10px">'
      + '<i class="pcor" style="background:' + esc(e.cor || '#5E646B') + '"></i>'
      + '<div><h2>' + esc(e.nome) + '</h2>'
      + '<p class="cts">' + m.itens.length + ' hóspedes, ' + m.diarias + ' diárias'
      + (m.contrato ? ', ' + brl(m.tarifa) + ' a diária' : ', sem contrato cadastrado') + '</p></div></div>'
      + '<button class="b sm" data-a="boletim" data-v="' + e.id + ':' + periodo.de + ':' + periodo.ate + '">'
      + ic('arquivo', 15) + 'Boletim</button></div>'
      + '<div class="tbl"><table><thead><tr><th>Hóspede</th><th>Apto</th><th>Entrada</th><th>Saída</th>'
      + '<th class="r">Diárias</th><th class="r">Valor</th></tr></thead><tbody>';
    m.itens.forEach((i) => {
      h += '<tr><td><b>' + esc(i.hospede_nome) + '</b></td><td>' + esc(i.apartamento) + '</td>'
        + '<td class="num">' + esc(dataCurta(i.entrada)) + '</td>'
        + '<td class="num">' + (i.saida ? esc(dataCurta(i.saida)) : '<span class="cap">em aberto</span>') + '</td>'
        + '<td class="r num"><b>' + i.diarias + '</b></td><td class="r num">' + brl(i.valor) + '</td></tr>';
    });
    m.avarias.forEach((i) => {
      h += '<tr class="avl"><td colspan="4">' + ic('alerta', 14, 'var(--vm)') + ' Avaria: ' + esc(i.hospede_nome)
        + '</td><td class="r">—</td><td class="r num">' + brl(i.valor) + '</td></tr>';
    });
    h += '</tbody><tfoot><tr><th colspan="4">Total</th><th class="r num">' + m.diarias + '</th>'
      + '<th class="r num">' + brl(m.valor_total) + '</th></tr></tfoot></table></div></section>';
  });

  if (!algum) {
    h += '<section class="card"><div class="cc">' + vazio('Nenhuma diária neste período',
      'Quando houver entrada de hóspede no período, a medição aparece aqui sozinha.') + '</div></section>';
  } else {
    h += '<section class="card total"><div class="ct"><h2>Total da quinzena</h2>'
      + '<b class="num tg">' + brl(totalGeral) + '</b></div></section>';
  }
  return h + '</div>';
}

function janelaBoletim(empresaId, de, ate) {
  const e = Dados.um('empresas', empresaId);
  const m = Dados.medicao(empresaId, null, de, ate);
  let corpo = '<div class="bol" id="bol">'
    + '<div class="bolh"><img src="' + IMG.logoEscuro + '" alt="R2S" class="bollogo">'
    + '<div><b>Boletim de medição</b><small>' + esc(CFG.empresa) + (CFG.cnpj ? ' · CNPJ ' + esc(CFG.cnpj) : '') + '</small></div></div>'
    + '<dl class="bold"><div><dt>Contratante</dt><dd>' + esc(e.nome) + '</dd></div>'
    + '<div><dt>Período</dt><dd>' + dataBR(de) + ' a ' + dataBR(ate) + '</dd></div>'
    + '<div><dt>Diária</dt><dd>' + brl(m.tarifa) + '</dd></div>'
    + '<div><dt>Emitido em</dt><dd>' + dataBR(hoje()) + '</dd></div></dl>'
    + '<table class="bolt"><thead><tr><th>#</th><th>Hóspede</th><th>Apto</th><th>Entrada</th><th>Saída</th>'
    + '<th class="r">Diárias</th><th class="r">Valor</th></tr></thead><tbody>';
  m.itens.forEach((i, n) => {
    corpo += '<tr><td class="num">' + (n + 1) + '</td><td>' + esc(i.hospede_nome) + '</td><td>' + esc(i.apartamento) + '</td>'
      + '<td class="num">' + dataCurta(i.entrada) + '</td><td class="num">' + (i.saida ? dataCurta(i.saida) : '—') + '</td>'
      + '<td class="r num">' + i.diarias + '</td><td class="r num">' + brl(i.valor) + '</td></tr>';
  });
  m.avarias.forEach((i) => {
    corpo += '<tr><td>—</td><td colspan="4">Avaria: ' + esc(i.hospede_nome) + '</td><td class="r">—</td>'
      + '<td class="r num">' + brl(i.valor) + '</td></tr>';
  });
  corpo += '</tbody><tfoot><tr><th colspan="5">Total a faturar</th><th class="r num">' + m.diarias + '</th>'
    + '<th class="r num">' + brl(m.valor_total) + '</th></tr></tfoot></table>'
    + '<p class="bolf">Conferido e emitido pelo Portal R2S em ' + dataBR(hoje()) + ' às ' + horaAgora() + '.</p></div>';
  Janela.abrir('Boletim de medição', corpo,
    '<button class="b" data-a="fecharjanela">Fechar</button>'
    + '<button class="b pri" data-a="imprimir">' + ic('arquivo', 17) + 'Imprimir ou salvar em PDF</button>', 820);
}

/* ============================================================ registro */

/* O registro só serve de auditoria se der para achar coisa nele.
   Com meses de uso e a equipe toda, a lista crua vira um muro.   */
const FILTROS_REGISTRO = [
  ['tudo', 'Tudo'],
  ['bloqueio', 'Bloqueios'],
  ['app', 'Pelo app'],
  ['portal', 'Pelo portal'],
];

function registroFiltrado() {
  const linhas = Dados.t('registro_atividades');
  const f = Tela.regFiltro || 'tudo';
  const b = (Tela.regBusca || '').toLowerCase().trim();
  return linhas.filter((r) => {
    if (f !== 'tudo' && r.origem !== f) return false;
    if (!b) return true;
    return String(r.acao || '').toLowerCase().includes(b)
      || String(r.usuario_nome || '').toLowerCase().includes(b);
  });
}

function telaRegistro() {
  const todas = Dados.t('registro_atividades');
  let h = '<div class="wrap">' + cabecalho('Registro de atividades',
    'Tudo que foi feito no sistema, com hora e autor. Ninguém apaga daqui, nem o master.');

  if (!todas.length) {
    return h + '<section class="card"><div class="cc">'
      + vazio('Nada registrado ainda', 'Cada entrada, saída, limpeza e avaria aparece aqui assim que acontecer.')
      + '</div></section></div>';
  }

  const f = Tela.regFiltro || 'tudo';
  h += '<div class="ph"><div class="seg">'
    + FILTROS_REGISTRO.map(([v, r]) => {
      const n = v === 'tudo' ? todas.length : todas.filter((x) => x.origem === v).length;
      return '<button data-a="regfiltro" data-v="' + v + '" aria-selected="' + (v === f) + '">'
        + esc(r) + (n ? ' <b class="num">' + n + '</b>' : '') + '</button>';
    }).join('')
    + '</div>'
    + '<div class="regb">' + ic('lupa', 17, 'var(--tx3)')
    + '<input type="search" placeholder="Procurar pessoa ou ação" '
    + 'data-i="regbusca" value="' + esc(Tela.regBusca || '') + '"></div></div>';

  h += '<section class="card">' + registroLista() + '</section></div>';
  return h;
}

function registroLista() {
  const linhas = registroFiltrado();
  if (!linhas.length) {
    return '<div class="cc">' + vazio('Nada com esse filtro',
      'Troque o filtro ou apague a busca para ver o resto.') + '</div>';
  }
  let diaAtual = '';
  let h = '<div class="reg">';
  linhas.forEach((r) => {
    const dia = diaDe(r.em);
    if (dia !== diaAtual) {
      diaAtual = dia;
      h += '<p class="regdia">' + esc(porExtenso(dia)) + '</p>';
    }
    const bloqueio = r.origem === 'bloqueio';
    h += '<div class="regl' + (bloqueio ? ' bq' : '') + '">'
      + '<b class="num regh">' + horaBR(r.em) + '</b>'
      + (r.usuario_nome ? av(r.usuario_nome, 'sm') : '<span class="av sm" style="background:var(--ond2)">?</span>')
      + '<div class="regt"><b>' + esc(r.acao) + '</b>'
      + '<small class="cap">' + esc(r.usuario_nome || 'sistema')
      + (r.unidade_id ? ' · ' + esc(Dados.nomeDe('unidades', r.unidade_id)) : '')
      + ' · ' + esc({ app: 'pelo app', portal: 'pelo portal', sistema: 'automático', bloqueio: 'tentativa bloqueada' }[r.origem] || r.origem)
      + '</small></div>'
      + (r.local_conferido ? ic('pino', 15, 'var(--vd)') : '')
      + '</div>';
  });
  return h + '</div>';
}
