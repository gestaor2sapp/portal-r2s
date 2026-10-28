/* ============================================================
   PORTAL R2S HOSPEDAGEM — CADASTROS
   Uma tela só, que serve todos os cadastros a partir do modelo.
   Mais o montador de apartamentos, que cria quartos e leitos em
   lote: ninguém vai cadastrar setenta e nove leitos um a um.
   ============================================================ */
'use strict';

function telaCadastros() {
  const atual = Tela.cadastro;
  let h = '<div class="wrap">' + cabecalho('Cadastros',
    'É daqui que o portal se abastece. A ordem da lista é a ordem de preencher.');

  if (Dados.vazio()) h += primeirosPassos();

  h += '<div class="cad">';

  /* coluna da esquerda */
  h += '<nav class="cadnav" aria-label="Cadastros">';
  ORDEM_CADASTROS.forEach((t) => {
    const m = MODELO[t];
    if (!podeLer(t)) return;
    const n = Dados.ativos(t).length;
    h += '<button class="cadb' + (t === atual ? ' on' : '') + '" data-a="cadastro" data-v="' + t + '"'
      + ' aria-current="' + (t === atual ? 'page' : 'false') + '">'
      + ic(m.icone, 17) + '<span>' + esc(m.plural) + '</span>'
      + '<b class="num">' + n + '</b></button>';
  });
  h += '</nav>';

  /* coluna da direita */
  h += '<section class="cadcorpo">';
  if (atual === 'unidades' || atual === 'apartamentos' || atual === 'quartos' || atual === 'leitos') {
    h += estrutura();
  } else {
    h += listaCadastro(atual);
  }
  h += '</section></div></div>';
  return h;
}

function primeirosPassos() {
  const passos = [
    ['empresas', 'Cadastre as empresas que contratam', Dados.ativos('empresas').length],
    ['centros_custo', 'Crie os centros de custo de cada uma', Dados.ativos('centros_custo').length],
    ['contratos', 'Lance o contrato com a tarifa e as regras', Dados.ativos('contratos').length],
    ['unidades', 'Monte as unidades, com apartamentos e leitos', Dados.ativos('leitos').length],
    ['insumos', 'Liste os insumos de limpeza', Dados.ativos('insumos').length],
    ['perfis', 'Libere o acesso da equipe', Dados.ativos('perfis').length],
  ];
  let h = '<section class="card comeco"><div class="ct"><h2>Comece por aqui</h2></div>'
    + '<p class="lead">O portal está vazio, como deve estar. Cada passo abaixo abastece o seguinte: '
    + 'sem empresa não há centro de custo, sem leito não há ocupação.</p><ol class="passoscad">';
  passos.forEach(([t, txt, n], i) => {
    if (!podeLer(t)) return;
    h += '<li class="' + (n ? 'feito' : '') + '"><span class="pn">' + (n ? ic('ok', 15, '#fff') : i + 1) + '</span>'
      + '<div><b>' + esc(txt) + '</b>'
      + (n ? '<small>' + n + ' cadastrado' + (n > 1 ? 's' : '') + '</small>' : '') + '</div>'
      + '<button class="b sm" data-a="cadastro" data-v="' + t + '">' + (n ? 'Ver' : 'Começar') + '</button></li>';
  });
  return h + '</ol></section>';
}

/* --------------------------------------------- lista comum */

function listaCadastro(tabela) {
  const m = MODELO[tabela];
  if (!m || !podeLer(tabela)) {
    return '<div class="card"><div class="cc">' + vazio('Sem acesso',
      'O seu perfil não vê este cadastro.') + '</div></div>';
  }
  const busca = (Tela.busca || '').toLowerCase().trim();
  let linhas = Dados.t(tabela).slice();
  if (busca && m.busca) {
    linhas = linhas.filter((r) => m.busca.some((c) => String(r[c] || '').toLowerCase().includes(busca)));
  }
  linhas.sort((a, b) => {
    if (a.ativo !== b.ativo) return a.ativo === false ? 1 : -1;
    const p = m.colunas[0].c;
    return String(a[p] || '').localeCompare(String(b[p] || ''), 'pt-BR', { numeric: true });
  });

  const pode = podeEscrever(tabela);
  let h = '<div class="card"><div class="ct"><div><h2>' + esc(m.plural) + '</h2>'
    + (m.sub ? '<p class="cts">' + esc(m.sub) + '</p>' : '') + '</div>'
    + (pode && !m.semCriar ? '<button class="b pri sm" data-a="novo" data-v="' + tabela + '">'
      + ic('mais', 16) + 'Novo' + '</button>' : '') + '</div>';

  if (m.busca && Dados.t(tabela).length > 6) {
    h += '<div class="cbusca">' + ic('lupa', 17, 'var(--tx3)')
      + '<input type="search" placeholder="Procurar em ' + esc(m.plural.toLowerCase()) + '" '
      + 'data-i="busca" value="' + esc(Tela.busca || '') + '"></div>';
  }

  if (!linhas.length) {
    h += '<div class="cc">' + (busca
      ? vazio('Nada encontrado', 'Nenhum registro com "' + busca + '".')
      : vazio('Ainda não há ' + m.plural.toLowerCase(),
        m.semCriar
          ? 'A pessoa aparece aqui depois de criar a conta dela na tela de entrada.'
          : 'Cadastre o primeiro para o portal começar a funcionar.',
        pode && !m.semCriar ? { a: 'novo', v: tabela, r: 'Cadastrar ' + m.titulo.toLowerCase() } : null))
      + '</div></div>';
    return h;
  }

  h += '<div class="tbl"><table><thead><tr>';
  m.colunas.forEach((c) => {
    if (c.so && Sessao.papel() !== c.so) return;
    h += '<th' + (c.f === 'dinheiro' ? ' class="r"' : '') + '>' + esc(c.r) + '</th>';
  });
  h += '<th class="r"></th></tr></thead><tbody>';

  linhas.forEach((r) => {
    h += '<tr' + (r.ativo === false ? ' class="off"' : '') + '>';
    m.colunas.forEach((c) => {
      if (c.so && Sessao.papel() !== c.so) return;
      h += '<td' + (c.f === 'dinheiro' ? ' class="r num"' : '') + '>' + celula(tabela, r, c) + '</td>';
    });
    h += '<td class="r acoes">';
    if (podeEscrever(tabela)) {
      h += '<button class="bi" data-a="editar" data-v="' + tabela + ':' + r.id + '" title="Editar">' + ic('editar', 16) + '</button>';
      h += '<button class="bi" data-a="' + (r.ativo === false ? 'reativar' : 'desativar') + '" data-v="' + tabela + ':' + r.id + '" '
        + 'title="' + (r.ativo === false ? 'Reativar' : 'Desativar') + '">'
        + ic(r.ativo === false ? 'sync' : 'x', 16) + '</button>';
    }
    h += '</td></tr>';
  });
  return h + '</tbody></table></div></div>';
}

function celula(tabela, r, c) {
  if (c.calculado) {
    if (c.c === '_leitos') {
      if (tabela === 'unidades') return '<b class="num">' + Dados.leitosDa(r.id).length + '</b>';
      if (tabela === 'apartamentos') return '<b class="num">' + Dados.quartosDo(r.id).reduce((s, q) => s + Dados.leitosDo(q.id).length, 0) + '</b>';
      if (tabela === 'quartos') return '<b class="num">' + Dados.leitosDo(r.id).length + '</b>';
    }
    if (c.c === '_quartos') return '<b class="num">' + Dados.quartosDo(r.id).length + '</b>';
    if (c.c === '_horario') {
      return r.hora_inicio
        ? '<b style="color:var(--am-t)">' + String(r.hora_inicio).slice(0, 5) + ' às ' + String(r.hora_fim || '').slice(0, 5) + '</b>'
        : '<span class="cap">sem trava</span>';
    }
    return '';
  }
  let v = r[c.c];
  if (c.rel) {
    const alvo = Dados.um(c.rel, v);
    if (!alvo) return '<span class="cap">—</span>';
    const nome = alvo.nome || alvo.codigo || alvo.numero;
    if (c.rel === 'empresas') {
      return '<span class="ccchip"><i style="background:' + esc(alvo.cor || '#5E646B') + '"></i>' + esc(nome) + '</span>';
    }
    return esc(nome);
  }
  if (v === null || v === undefined || v === '') return '<span class="cap">—</span>';
  if (c.f === 'dinheiro') return Sessao.veValores() ? brl(v) : trava();
  if (c.f === 'cpf') return esc(fmtCPF(v));
  if (c.f === 'cnpj') return esc(fmtCNPJ(v));
  if (c.f === 'telefone') return esc(fmtTelefone(v));
  if (c.f === 'data') return esc(dataBR(v));
  if (c.f === 'sim') return v ? ic('ok', 15, 'var(--vd)') : '<span class="cap">não</span>';
  if (c.c === 'papel') {
    const p = PAPEIS.find((x) => x[0] === v);
    return chip(p ? p[1] : v, v === 'master' ? 'am' : '', true);
  }
  if (c.c === 'situacao' || c.c === 'status') {
    const k = { livre: 'vd', ocupado: '', limpeza: 'am', bloqueado: 'vm', reservado: 'az' }[v] || '';
    return chip(String(v).charAt(0).toUpperCase() + String(v).slice(1), k);
  }
  let txt = String(v);
  if (c.prefixo) txt = c.prefixo + txt;
  if (c.principal) {
    const cor = c.cor && r[c.cor];
    return (cor ? '<i class="pcor" style="background:' + esc(cor) + '"></i>' : '') + '<b>' + esc(txt) + '</b>';
  }
  return esc(txt);
}

/* =========================================================
   ESTRUTURA: unidade → apartamento → quarto → leito
   Uma árvore, porque é assim que o prédio é.
   ========================================================= */

function estrutura() {
  const unidades = Dados.ativos('unidades');
  const pode = podeEscrever('unidades');

  let h = '<div class="card"><div class="ct"><div><h2>Unidades, apartamentos, quartos e leitos</h2>'
    + '<p class="cts">O leito é a menor peça: é ele que fica ocupado, é ele que entra na medição.</p></div>'
    + (pode ? '<button class="b pri sm" data-a="novo" data-v="unidades">' + ic('mais', 16) + 'Nova unidade</button>' : '')
    + '</div>';

  if (!unidades.length) {
    return h + '<div class="cc">' + vazio('Nenhuma unidade ainda',
      'A unidade é o alojamento. Dentro dela ficam os apartamentos, e dentro deles os quartos e leitos.',
      pode ? { a: 'novo', v: 'unidades', r: 'Cadastrar a primeira unidade' } : null) + '</div></div>';
  }

  h += '<div class="arvore">';
  unidades.forEach((u) => {
    const aptos = Dados.aptosDa(u.id);
    const c = Dados.contagem(u.id);
    const aberta = Tela.unidadeAberta === u.id || unidades.length === 1;
    h += '<div class="aru">'
      + '<div class="aruh"><button class="arux" data-a="abrirunidade" data-v="' + u.id + '" aria-expanded="' + aberta + '">'
      + ic(aberta ? 'baixo' : 'dir', 17) + '</button>'
      + placa(u, true)
      + '<div class="arui"><b class="num">' + aptos.length + ' apartamentos, ' + c.total + ' leitos</b>'
      + '<small class="cap">' + c.ocupado + ' ocupados, ' + c.livre + ' livres</small></div>'
      + (pode ? '<div class="arub">'
        + '<button class="b sm" data-a="montar" data-v="' + u.id + '">' + ic('mais', 15) + 'Montar apartamento</button>'
        + '<button class="bi" data-a="editar" data-v="unidades:' + u.id + '" title="Editar unidade">' + ic('editar', 16) + '</button>'
        + '</div>' : '') + '</div>';

    if (aberta) {
      if (!aptos.length) {
        h += '<div class="arvazio">Nenhum apartamento nesta unidade. '
          + (pode ? 'Use o botão <b>Montar apartamento</b>: ele cria o apartamento, os quartos e os leitos de uma vez.' : '') + '</div>';
      }
      aptos.forEach((ap) => {
        const quartos = Dados.quartosDo(ap.id);
        const nLeitos = quartos.reduce((s, q) => s + Dados.leitosDo(q.id).length, 0);
        h += '<div class="ara"><div class="arah"><b>Apto ' + esc(ap.numero) + '</b>'
          + '<span class="cap">' + quartos.length + ' quartos, ' + nLeitos + ' leitos'
          + (ap.exclusivo_empresa_id ? ', exclusivo de ' + esc(Dados.nomeDe('empresas', ap.exclusivo_empresa_id)) : '')
          + '</span>'
          + (pode ? '<span class="arab">'
            + '<button class="bi" data-a="novofilho" data-v="quartos:apartamento_id:' + ap.id + '" title="Adicionar quarto">' + ic('mais', 15) + '</button>'
            + '<button class="bi" data-a="editar" data-v="apartamentos:' + ap.id + '" title="Editar">' + ic('editar', 15) + '</button>'
            + '</span>' : '') + '</div>';
        quartos.forEach((q) => {
          const leitos = Dados.leitosDo(q.id);
          h += '<div class="arq"><span class="arqn">Quarto ' + q.numero + (q.nome ? ' · ' + esc(q.nome) : '') + '</span>'
            + '<span class="arl">';
          leitos.forEach((l) => {
            const k = { livre: 'vd', ocupado: 'oc', limpeza: 'am', bloqueado: 'vm', reservado: 'az' }[l.situacao] || '';
            h += '<button class="arleito ' + k + '" data-a="editar" data-v="leitos:' + l.id + '" '
              + 'title="Leito ' + l.numero + ', ' + l.situacao + '">' + l.numero + '</button>';
          });
          if (pode) {
            h += '<button class="arleito add" data-a="novofilho" data-v="leitos:quarto_id:' + q.id + '" title="Adicionar leito">+</button>';
          }
          h += '</span>'
            + (pode ? '<button class="bi" data-a="editar" data-v="quartos:' + q.id + '" title="Editar quarto">' + ic('editar', 14) + '</button>' : '')
            + '</div>';
        });
        h += '</div>';
      });
    }
    h += '</div>';
  });
  h += '</div>';

  h += '<div class="legenda"><span><i class="lg vd"></i>livre</span><span><i class="lg oc"></i>ocupado</span>'
    + '<span><i class="lg am"></i>em limpeza</span><span><i class="lg vm"></i>bloqueado</span>'
    + '<span><i class="lg az"></i>reservado</span></div>';
  return h + '</div>';
}

/* --------------------------------------- montar apartamento */

function janelaMontar(unidadeId) {
  const u = Dados.um('unidades', unidadeId);
  const ccs = Dados.ativos('centros_custo');
  const empresas = Dados.ativos('empresas');
  const corpo = '<p class="lead" style="margin-top:0">Cria o apartamento, os quartos e os leitos de uma vez só. '
    + 'Depois dá para ajustar cada peça.</p>'
    + '<form id="form"><div class="fgrid">'
    + '<div class="fcampo"><label for="m_num">Número do apartamento<i class="ob">*</i></label>'
    + '<input id="m_num" type="text" placeholder="101"></div>'
    + '<div class="fcampo"><label for="m_andar">Andar</label><input id="m_andar" type="text"></div>'
    + '<div class="fcampo"><label for="m_quartos">Quantos quartos<i class="ob">*</i></label>'
    + '<input id="m_quartos" type="text" inputmode="numeric" value="3"></div>'
    + '<div class="fcampo"><label for="m_leitos">Leitos por quarto<i class="ob">*</i></label>'
    + '<input id="m_leitos" type="text" inputmode="numeric" value="2">'
    + '<small class="fdc">Separe por vírgula para quartos diferentes: 2,2,1</small></div>'
    + '<div class="fcampo"><label for="m_tipo">Tipo de cama</label><select id="m_tipo">'
    + '<option value="solteiro">Solteiro</option><option value="beliche_baixo">Beliche</option>'
    + '<option value="casal">Casal</option></select></div>'
    + '<div class="fcampo"><label for="m_cc">Centro de custo padrão</label><select id="m_cc"><option value="">—</option>'
    + ccs.map((c) => '<option value="' + c.id + '">' + esc(c.codigo + ' — ' + c.nome) + '</option>').join('')
    + '</select></div>'
    + '<div class="fcampo largo"><label for="m_emp">Exclusivo de uma empresa</label><select id="m_emp"><option value="">Compartilhado</option>'
    + empresas.map((e) => '<option value="' + e.id + '">' + esc(e.nome) + '</option>').join('')
    + '</select></div>'
    + '</div></form>'
    + '<p class="fprev" id="m_prev"></p>';
  Janela.abrir('Montar apartamento em ' + (u ? u.nome : ''), corpo,
    '<button class="b" data-a="fecharjanela">Cancelar</button>'
    + '<button class="b pri" data-a="montarsalvar" data-v="' + unidadeId + '">' + ic('ok', 17) + 'Criar</button>', 680);
  previaMontar();
}

function lerLeitos() {
  const q = parseInt($('#m_quartos') ? $('#m_quartos').value : '0', 10) || 0;
  const bruto = ($('#m_leitos') ? $('#m_leitos').value : '').trim();
  const partes = bruto.split(',').map((x) => parseInt(x.trim(), 10)).filter((x) => x > 0);
  const lista = [];
  for (let i = 0; i < q; i++) lista.push(partes.length ? (partes[i] !== undefined ? partes[i] : partes[partes.length - 1]) : 0);
  return lista;
}

function previaMontar() {
  const el = $('#m_prev');
  if (!el) return;
  const lista = lerLeitos();
  const total = lista.reduce((s, n) => s + n, 0);
  el.innerHTML = total
    ? 'Vai criar <b>' + lista.length + ' quartos</b> e <b>' + total + ' leitos</b> ('
      + lista.map((n, i) => 'quarto ' + (i + 1) + ': ' + n).join(', ') + ').'
    : 'Preencha quantos quartos e quantos leitos.';
}

async function montarSalvar(unidadeId) {
  const numero = ($('#m_num').value || '').trim();
  const lista = lerLeitos();
  if (!numero) { avisar('Falta o número', 'Diga qual é o número do apartamento.', 'atencao'); return; }
  if (!lista.length || !lista.reduce((s, n) => s + n, 0)) {
    avisar('Falta a contagem', 'Diga quantos quartos e quantos leitos por quarto.', 'atencao'); return;
  }
  const botao = $('[data-a="montarsalvar"]');
  if (botao) { botao.disabled = true; botao.textContent = 'Criando…'; }
  try {
    const apto = await Dados.inserir('apartamentos', {
      unidade_id: unidadeId,
      numero: numero,
      andar: ($('#m_andar').value || '').trim() || null,
      centro_custo_padrao_id: $('#m_cc').value || null,
      exclusivo_empresa_id: $('#m_emp').value || null,
    });
    const tipo = $('#m_tipo').value || 'solteiro';
    for (let i = 0; i < lista.length; i++) {
      const quarto = await Dados.inserir('quartos', { apartamento_id: apto.id, numero: i + 1 });
      for (let j = 0; j < lista[i]; j++) {
        await Dados.inserir('leitos', { quarto_id: quarto.id, numero: j + 1, tipo: tipo, situacao: 'livre' });
      }
    }
    Dados.registrar('Montou o apartamento ' + numero, { entidade: 'apartamentos', entidade_id: apto.id, unidade_id: unidadeId });
    Janela.fechar();
    Tela.unidadeAberta = unidadeId;
    avisar('Apartamento ' + numero + ' criado',
      lista.length + ' quartos e ' + lista.reduce((s, n) => s + n, 0) + ' leitos.', 'ok');
    desenhar();
  } catch (e) {
    if (botao) { botao.disabled = false; botao.innerHTML = ic('ok', 17) + 'Criar'; }
    avisar('Não consegui criar', e.mensagem || 'Tente de novo.', 'erro');
  }
}
