/* ============================================================
   PORTAL R2S HOSPEDAGEM — APP DA EQUIPE
   O que roda no celular de quem está na unidade: operador de
   campo e equipe de limpeza. Câmera de verdade, chegada
   conferida por GPS e trava de horário.
   ============================================================ */
'use strict';

const App = {
  aba: 'inicio',
  limpeza: null,      // id da limpeza aberta
  passo: 0,
  pedido: {},         // insumo_id -> quantidade
  posicao: null,      // onde a equipe estava na chegada
  enviando: false,
};

/* --------------------------------------------- foto: câmera */

/* Encolhe a foto antes de subir. Numa unidade com sinal fraco,
   mandar 4 MB por foto é o mesmo que não mandar.              */
function encolherFoto(arquivo, ladoMax) {
  return new Promise((ok, falhou) => {
    const leitor = new FileReader();
    leitor.onload = () => {
      const img = new Image();
      img.onload = () => {
        const max = ladoMax || 1280;
        let { width: w, height: h } = img;
        if (w > max || h > max) {
          if (w > h) { h = Math.round(h * max / w); w = max; }
          else { w = Math.round(w * max / h); h = max; }
        }
        const tela = document.createElement('canvas');
        tela.width = w; tela.height = h;
        tela.getContext('2d').drawImage(img, 0, 0, w, h);
        tela.toBlob((b) => (b ? ok({ blob: b, largura: w, altura: h }) : falhou(new Error('falhou'))), 'image/jpeg', 0.72);
      };
      img.onerror = () => falhou(new Error('imagem inválida'));
      img.src = leitor.result;
    };
    leitor.onerror = () => falhou(new Error('leitura falhou'));
    leitor.readAsDataURL(arquivo);
  });
}

/* Abre a câmera e devolve o arquivo escolhido. Usa o campo fixo do
   index.html: campo criado na hora some em alguns celulares.      */
function abrirCamera(frontal, aoEscolher) {
  const campo = document.getElementById('camera');
  if (!campo) return;
  if (frontal) campo.setAttribute('capture', 'user');
  else campo.setAttribute('capture', 'environment');
  campo.onchange = async () => {
    const arquivo = campo.files && campo.files[0];
    campo.value = '';            // deixa escolher a mesma foto de novo
    campo.onchange = null;
    if (!arquivo) return;
    await aoEscolher(arquivo);
  };
  campo.click();
}

function pedirFoto(momento, comodo) {
  abrirCamera(momento === 'selfie_epi', (arquivo) => guardarFoto(arquivo, momento, comodo));
}

async function guardarFoto(arquivo, momento, comodo) {
  const l = Dados.um('limpezas', App.limpeza);
  if (!l) return;
  avisar('Enviando a foto', 'Um instante…', 'ok');
  try {
    const pequena = await encolherFoto(arquivo);
    const nome = l.id + '/' + momento + '-' + (comodo || 'geral').replace(/\s+/g, '-').toLowerCase() + '-' + Date.now() + '.jpg';
    const url = await Banco.subirFoto('fotos-limpeza', nome, pequena.blob);
    /* A localização é a da chegada, guardada uma vez. Pedir o GPS a
       cada foto gastaria bateria e faria a equipe esperar à toa.   */
    const posicao = App.posicao;
    await Dados.inserir('fotos', {
      limpeza_id: l.id, momento: momento, comodo: comodo || null, url: url,
      largura: pequena.largura, altura: pequena.altura, bytes: pequena.blob.size,
      tirada_em: agoraISO(), enviada_por: Sessao.perfil.id,
      latitude: posicao ? posicao.lat : null, longitude: posicao ? posicao.lon : null,
      apagar_depois_de: somaDias(hoje(), 30 * (CFG.guardaDeFotosMeses || 12)),
    });
    const campos = {};
    if (momento === 'antes') campos.fotos_antes = (l.fotos_antes || 0) + 1;
    if (momento === 'depois') campos.fotos_depois = (l.fotos_depois || 0) + 1;
    if (momento === 'selfie_epi') { campos.selfie_epi_url = url; campos.selfie_epi_em = agoraISO(); }
    if (Object.keys(campos).length) await Dados.atualizar('limpezas', l.id, campos);
    avisar('Foto guardada', '', 'ok');
    desenhar();
  } catch (e) {
    avisar('Não consegui enviar a foto', e.mensagem || 'Tente de novo.', 'erro');
  }
}

function ondeEstou() {
  return new Promise((ok, falhou) => {
    if (!navigator.geolocation) return falhou(new Error('sem gps'));
    navigator.geolocation.getCurrentPosition(
      (p) => ok({ lat: p.coords.latitude, lon: p.coords.longitude, precisao: p.coords.accuracy }),
      () => falhou(new Error('recusado')),
      { enableHighAccuracy: true, timeout: 6000, maximumAge: 120000 }
    );
  });
}

function distancia(lat1, lon1, lat2, lon2) {
  const R = 6371000, g = Math.PI / 180;
  const a = Math.sin((lat2 - lat1) * g / 2) ** 2
    + Math.cos(lat1 * g) * Math.cos(lat2 * g) * Math.sin((lon2 - lon1) * g / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.sqrt(a)));
}

/* ============================================================ casca */

/* Na prévia, a gestão escolhe qual app quer ver. Fora dela, vale
   sempre o papel de verdade da pessoa.                          */
function papelDoApp() {
  return Tela.previaPapel || Sessao.papel();
}

/* A tela de bloqueio promete, em letras, que "a tentativa fica
   registrada". A função que registra mora no banco desde o começo,
   mas ninguém a chamava — a promessa era falsa. Agora é chamada,
   uma vez por entrada, não a cada vez que a tela se redesenha.   */
let bloqueioJaGravado = false;
function esqueceBloqueioGravado() { bloqueioJaGravado = false; }

function gravarTentativaForaDoHorario() {
  if (bloqueioJaGravado) return;
  bloqueioJaGravado = true;
  Banco.funcao('registrar_bloqueio', {
    p_acao: 'abrir o app',
    p_unidade: (Sessao.perfil || {}).unidade_padrao_id || null,
  }).catch((e) => {
    bloqueioJaGravado = false;
    console.error('Portal R2S — não consegui registrar a tentativa fora do horário:', e);
  });
}

function telaApp() {
  if (Sessao.temTrava() && !Sessao.noExpediente()) { gravarTentativaForaDoHorario(); return appBloqueado(); }
  const papel = papelDoApp();
  let corpo, abas;
  if (papel === 'camareira') {
    abas = [['Limpezas', 'prancheta', 'inicio'], ['Insumos', 'caixa', 'insumos'],
      ['Avarias', 'alerta', 'avarias'], ['Perfil', 'pessoa', 'perfil']];
    corpo = App.aba === 'insumos' ? appInsumos() : App.aba === 'avarias' ? appAvarias()
      : App.aba === 'perfil' ? appPerfil() : (App.limpeza ? appFluxo() : appLimpezas());
  } else {
    abas = [['Início', 'casa', 'inicio'], ['Entrada', 'entrar', 'entrada'],
      ['Saída', 'sair', 'saida'], ['Perfil', 'pessoa', 'perfil']];
    corpo = App.aba === 'entrada' ? appEntrada() : App.aba === 'saida' ? appSaida()
      : App.aba === 'perfil' ? appPerfil() : appInicio();
  }
  return '<div class="app">' + corpo + appAbas(abas) + '</div>';
}

function appAbas(abas) {
  return '<nav class="ftabs">' + abas.map(([r, i, v]) =>
    '<button data-a="aba" data-v="' + v + '" aria-current="' + (App.aba === v) + '">'
    + ic(i, 21) + '<span>' + esc(r) + '</span></button>').join('') + '</nav>';
}

function appCabeca(titulo, sub, voltar) {
  const un = Sessao.perfil && Sessao.perfil.unidade_padrao_id
    ? Dados.um('unidades', Sessao.perfil.unidade_padrao_id) : null;
  return '<header class="fhead"><div class="l1">'
    + '<div style="display:flex;align-items:center;gap:9px">'
    + (voltar
      ? '<button class="fback" data-a="' + voltar + '" aria-label="Voltar">' + ic('volta', 21, '#fff') + '</button>'
      : '<img src="' + IMG.marca + '" alt="R2S" style="width:27px;height:28px">')
    + '<span class="u">' + esc(un ? un.nome + ', ' + un.cidade : (CFG.empresa || 'R2S')) + '</span></div>'
    + av(Sessao.nome()) + '</div>'
    + '<div><h2>' + esc(titulo) + '</h2><p>' + esc(sub) + '</p></div>'
    + (Fila.pendentes() ? '<div class="fila">' + ic('nuvemOff', 15) + Fila.pendentes()
      + ' registro' + (Fila.pendentes() > 1 ? 's' : '') + ' esperando internet</div>' : '')
    + '</header>';
}

function appBloqueado() {
  return '<div class="app"><div class="bloq">'
    + '<div class="bolabloq">' + ic('relogioOff', 44, '#fff', 1.6) + '</div>'
    + '<h2>App fora do horário</h2>'
    + '<p>São ' + horaAgora() + '. O seu acesso funciona das <b>' + esc(Sessao.janela()) + '</b>.</p>'
    + '<p class="bloqp">Esta trava está no banco de dados, não neste aparelho: mudar o relógio do celular não libera, '
    + 'e a tentativa fica registrada.</p>'
    + '<button class="b lg" data-a="sair">Sair</button></div></div>';
}

/* ============================================================ operador */

function appInicio() {
  const un = Sessao.perfil.unidade_padrao_id
    ? Dados.um('unidades', Sessao.perfil.unidade_padrao_id)
    : Dados.ativos('unidades')[0];
  if (!un) {
    return appCabeca('Olá, ' + Sessao.nome().split(' ')[0], porExtenso())
      + '<div class="fscroll">' + vazio('Nenhuma unidade', 'Peça ao administrador para ligar o seu perfil a uma unidade.') + '</div>';
  }
  const c = Dados.contagem(un.id);
  const hj = hoje();
  const movimento = Dados.t('estadias').filter((e) =>
    diaDe(e.entrada_em) === hj || diaDe(e.saida_em) === hj);

  let h = appCabeca('Olá, ' + Sessao.nome().split(' ')[0], porExtenso());
  h += '<div class="fscroll"><section class="fcard">'
    + '<div style="display:flex;align-items:baseline;gap:9px">'
    + '<b class="num" style="font-size:27px;line-height:1">' + c.ocupado + ' de ' + c.total + '</b>'
    + '<span style="font-size:14px;color:var(--tx2)">leitos ocupados</span></div>'
    + barra(c.pct, 'var(--asf)')
    + '<span class="cap">' + c.livre + ' livres, ' + c.limpeza + ' em limpeza, ' + c.bloqueado + ' bloqueados</span></section>'
    + '<button class="b pri lg" data-a="aba" data-v="entrada">' + ic('entrar', 20) + 'Registrar entrada</button>'
    + '<button class="b lg" data-a="aba" data-v="saida">' + ic('sair', 19) + 'Registrar saída</button>';

  h += '<section class="fcard"><b style="font-size:16px;font-weight:700">Hoje na unidade</b><div>';
  if (!movimento.length) {
    h += '<p class="cap" style="padding:10px 0">Nenhuma entrada ou saída registrada hoje.</p>';
  } else {
    movimento.forEach((e) => {
      const saiu = diaDe(e.saida_em) === hj;
      const hosp = Dados.um('hospedes', e.hospede_id) || {};
      const ctx = Dados.contexto(e.leito_id) || {};
      h += '<div style="display:flex;gap:12px;align-items:center;padding:7px 0;border-top:1px solid var(--lin2)">'
        + '<b class="num" style="width:44px;font-size:15px">' + horaBR(saiu ? e.saida_em : e.entrada_em) + '</b>'
        + '<div><b style="font-size:14px;font-weight:600;display:block">'
        + (saiu ? 'Saída' : 'Entrada') + ' de ' + esc(hosp.nome || '') + '</b>'
        + '<small class="cap">' + esc(ctx.rotulo || '') + '</small></div></div>';
    });
  }
  return h + '</div></section></div>';
}

function appEntrada() {
  const un = Sessao.perfil.unidade_padrao_id ? Dados.um('unidades', Sessao.perfil.unidade_padrao_id) : Dados.ativos('unidades')[0];
  if (!un) return appCabeca('Entrada', 'Sem unidade') + '<div class="fscroll"></div>';
  const livres = Dados.leitosDa(un.id).filter((l) => l.situacao === 'livre' || l.situacao === 'reservado');
  let h = appCabeca('Registrar entrada', livres.length + ' leitos disponíveis', 'aba:inicio');
  h += '<div class="fscroll">';
  if (!livres.length) {
    h += vazio('Nenhum leito livre', 'Todos os leitos desta unidade estão ocupados, em limpeza ou bloqueados.');
  } else {
    h += '<p class="cap">Escolha o leito onde o hóspede vai ficar.</p><div class="flista">';
    livres.forEach((l) => {
      h += '<button class="fitem" data-a="appentrada" data-v="' + l.id + '">'
        + '<span class="fii ' + (l.situacao === 'reservado' ? 'az' : 'vd') + '">' + ic('cama', 19) + '</span>'
        + '<span class="fit"><b>Apto ' + esc(l.apto.numero) + ', quarto ' + l.quarto.numero + ', leito ' + l.numero + '</b>'
        + '<small>' + esc(tipoDeCama(l)) + (l.situacao === 'reservado' ? ' · reservado' : '') + '</small></span>'
        + ic('dir', 18, 'var(--ond2)') + '</button>';
    });
    h += '</div>';
  }
  return h + '</div>';
}

function appSaida() {
  const un = Sessao.perfil.unidade_padrao_id ? Dados.um('unidades', Sessao.perfil.unidade_padrao_id) : Dados.ativos('unidades')[0];
  if (!un) return appCabeca('Saída', 'Sem unidade') + '<div class="fscroll"></div>';
  const ocupados = Dados.leitosDa(un.id).filter((l) => l.situacao === 'ocupado');
  let h = appCabeca('Registrar saída', ocupados.length + ' leitos ocupados', 'aba:inicio');
  h += '<div class="fscroll">';
  if (!ocupados.length) {
    h += vazio('Nenhum leito ocupado', 'Não há hóspede para dar saída nesta unidade.');
  } else {
    h += '<div class="flista">';
    ocupados.forEach((l) => {
      const est = Dados.estadiaDoLeito(l.id);
      const hosp = est ? Dados.um('hospedes', est.hospede_id) : null;
      h += '<button class="fitem" data-a="appsaida" data-v="' + (est ? est.id : '') + '">'
        + (hosp ? av(hosp.nome) : '<span class="fii">' + ic('cama', 19) + '</span>')
        + '<span class="fit"><b>' + esc(hosp ? hosp.nome : 'Sem hóspede') + '</b>'
        + '<small>Apto ' + esc(l.apto.numero) + ', quarto ' + l.quarto.numero + ', leito ' + l.numero
        + (est ? ' · desde ' + dataCurta(est.entrada_em) : '') + '</small></span>'
        + ic('dir', 18, 'var(--ond2)') + '</button>';
    });
    h += '</div>';
  }
  return h + '</div>';
}

/* ============================================================ limpeza */

function appLimpezas() {
  const minhas = Dados.minhasLimpezas();
  const feitasHoje = Dados.t('limpezas').filter((l) =>
    l.status === 'concluida' && diaDe(l.finalizada_em) === hoje()
    && l.responsavel_id === Sessao.perfil.id);

  let h = appCabeca('Olá, ' + Sessao.nome().split(' ')[0],
    minhas.length ? minhas.length + ' limpeza' + (minhas.length > 1 ? 's' : '') + ' para hoje' : porExtenso());
  h += '<div class="fscroll">';

  if (feitasHoje.length) {
    h += '<div class="fok">' + ic('ok', 18, 'var(--vd)') + '<b>' + feitasHoje.length
      + ' limpeza' + (feitasHoje.length > 1 ? 's concluídas' : ' concluída') + ' hoje</b></div>';
  }

  if (!minhas.length) {
    h += vazio('Nenhuma limpeza na fila',
      'Quando um hóspede der saída, a limpeza do apartamento aparece aqui.');
  } else {
    h += '<div class="flista">';
    minhas.forEach((l) => {
      const ap = Dados.um('apartamentos', l.apartamento_id);
      const itens = Dados.itensDaLimpeza(l.id);
      const feitos = itens.filter((i) => i.feito).length;
      h += '<button class="fitem alto" data-a="abrirlimpeza" data-v="' + l.id + '">'
        + '<span class="fii ' + (l.prioridade ? 'vm' : l.status === 'andamento' ? 'az' : 'am') + '">'
        + ic('prancheta', 19) + '</span>'
        + '<span class="fit"><b>Apto ' + esc(ap ? ap.numero : '—') + '</b>'
        + '<small>' + ({ saida: 'Saída de hóspede', semanal: 'Limpeza semanal', extra: 'Extra', vistoria: 'Vistoria' }[l.tipo] || l.tipo)
        + (l.status === 'andamento' ? ' · começou ' + horaBR(l.iniciada_em) : '')
        + (feitos ? ' · ' + feitos + ' de ' + itens.length + ' itens' : '') + '</small></span>'
        + (l.prioridade ? chip('prioridade', 'vm') : '')
        + ic('dir', 18, 'var(--ond2)') + '</button>';
    });
    h += '</div>';
  }
  return h + '</div>';
}

const PASSOS = ['Chegada', 'Selfie com EPI', 'Fotos antes', 'Checklist', 'Fotos depois', 'Avarias', 'Conferir'];

function appFluxo() {
  const l = Dados.um('limpezas', App.limpeza);
  if (!l) { App.limpeza = null; return appLimpezas(); }
  const ap = Dados.um('apartamentos', l.apartamento_id);
  const p = App.passo;

  let h = appCabeca('Apto ' + (ap ? ap.numero : ''), PASSOS[p], 'fecharlimpeza');
  h += '<div class="passos">' + PASSOS.map((r, i) =>
    '<i class="' + (i < p ? 'ok' : i === p ? 'on' : '') + '"></i>').join('') + '</div>';
  h += '<div class="fscroll">';

  if (p === 0) h += passoChegada(l);
  else if (p === 1) h += passoSelfie(l);
  else if (p === 2) h += passoFotos(l, 'antes');
  else if (p === 3) h += passoChecklist(l);
  else if (p === 4) h += passoFotos(l, 'depois');
  else if (p === 5) h += passoAvarias(l);
  else h += passoConferir(l);

  return h + '</div>';
}

function passoChegada(l) {
  const ap = Dados.um('apartamentos', l.apartamento_id);
  const un = Dados.unidadeDoApto(l.apartamento_id);
  if (l.local_conferido || l.iniciada_em) {
    return '<div class="fok">' + ic('ok', 18, 'var(--vd)') + '<b>Chegada registrada às ' + horaBR(l.iniciada_em) + '</b></div>'
      + '<button class="b pri lg" data-a="passo" data-v="1">Continuar' + ic('dir', 18) + '</button>';
  }
  return '<section class="fcard"><b style="font-size:17px">Apto ' + esc(ap ? ap.numero : '') + '</b>'
    + '<p class="cap">' + esc(un ? un.nome + ', ' + un.cidade : '') + '</p>'
    + '<p style="font-size:14.5px;line-height:1.5">Confirme que você chegou. O celular vai pedir a localização só '
    + 'para registrar que o trabalho começou na unidade.</p></section>'
    + '<button class="b pri lg" data-a="chegada">' + ic('pino', 20) + 'Cheguei, começar a limpeza</button>';
}

function passoSelfie(l) {
  if (l.selfie_epi_url) {
    return '<div class="fok">' + ic('ok', 18, 'var(--vd)') + '<b>Selfie registrada às ' + horaBR(l.selfie_epi_em) + '</b></div>'
      + '<div class="fgal"><img src="' + esc(Fotos.url(l.selfie_epi_url)) + '" alt="Selfie com EPI"></div>'
      + '<button class="b lg" data-a="tirarfoto" data-v="selfie_epi:">' + ic('camera', 18) + 'Tirar outra</button>'
      + '<button class="b pri lg" data-a="passo" data-v="2">Continuar' + ic('dir', 18) + '</button>';
  }
  return '<section class="fcard"><b style="font-size:17px">Selfie com o EPI</b>'
    + '<p style="font-size:14.5px;line-height:1.5">Tire uma foto sua com os equipamentos de proteção: '
    + 'luvas, máscara e o que mais a unidade exigir. É a prova de que o trabalho começou com segurança.</p></section>'
    + '<button class="b pri lg" data-a="tirarfoto" data-v="selfie_epi:">' + ic('camera', 20) + 'Tirar a selfie</button>';
}

function passoFotos(l, momento) {
  const comodos = CFG.comodos || ['Quarto 1', 'Quarto 2', 'Banheiro', 'Cozinha'];
  const fotos = Dados.t('fotos').filter((f) => f.limpeza_id === l.id && f.momento === momento);
  const feitos = comodos.filter((c) => fotos.some((f) => f.comodo === c));
  const falta = comodos.filter((c) => !feitos.includes(c));

  let h = '<section class="fcard"><b style="font-size:17px">Fotos de ' + (momento === 'antes' ? 'antes' : 'depois') + '</b>'
    + '<p style="font-size:14.5px;line-height:1.5">Uma foto de cada cômodo'
    + (momento === 'antes' ? ', do jeito que você encontrou.' : ', com o serviço pronto.') + '</p></section>';

  h += '<div class="fcomodos">';
  comodos.forEach((c) => {
    const f = fotos.find((x) => x.comodo === c);
    h += '<button class="fcomodo' + (f ? ' ok' : '') + '" data-a="tirarfoto" data-v="' + momento + ':' + esc(c) + '">'
      + (f ? '<img src="' + esc(Fotos.url(f.url)) + '" alt="' + esc(c) + '">'
        : '<span class="fci">' + ic('camera', 24, 'var(--tx3)') + '</span>')
      + '<span class="fcn">' + esc(c) + (f ? ' ' + ic('ok', 13, 'var(--vd)') : '') + '</span></button>';
  });
  h += '</div>';

  h += '<button class="b pri lg"' + (falta.length ? ' disabled' : '')
    + ' data-a="passo" data-v="' + (momento === 'antes' ? 3 : 5) + '">'
    + (falta.length
      ? (falta.length === 1 ? 'Falta 1 foto' : 'Faltam ' + falta.length + ' fotos')
      : 'Continuar' + ic('dir', 18)) + '</button>';
  if (falta.length) h += '<p class="cap" style="text-align:center">Falta: ' + esc(falta.join(', ')) + '</p>';
  return h;
}

function passoChecklist(l) {
  const itens = Dados.itensDaLimpeza(l.id);
  if (!itens.length) {
    return vazio('Checklist vazio', 'Ninguém montou o roteiro da limpeza ainda. Pode seguir.')
      + '<button class="b pri lg" data-a="passo" data-v="4">Continuar' + ic('dir', 18) + '</button>';
  }
  const grupos = {};
  itens.forEach((i) => { (grupos[i.grupo] = grupos[i.grupo] || []).push(i); });
  const feitos = itens.filter((i) => i.feito).length;
  const obrigaFalta = itens.filter((i) => !i.feito).length;

  let h = '<div class="fprog"><b class="num">' + feitos + ' de ' + itens.length + '</b>'
    + barra(Math.round(feitos / itens.length * 100), 'var(--vd)') + '</div>';
  Object.keys(grupos).forEach((g) => {
    h += '<section class="fcard grupo"><b>' + esc(g) + '</b><div>';
    grupos[g].forEach((i) => {
      h += '<label class="check' + (i.feito ? ' on' : '') + '">'
        + '<input type="checkbox" data-a="item" data-v="' + i.id + '"' + (i.feito ? ' checked' : '') + '>'
        + '<span class="cbox">' + (i.feito ? ic('ok', 14, '#fff') : '') + '</span>'
        + '<span>' + esc(i.descricao) + '</span></label>';
    });
    h += '</div></section>';
  });
  h += '<button class="b pri lg"' + (obrigaFalta ? ' disabled' : '') + ' data-a="passo" data-v="4">'
    + (obrigaFalta
      ? (obrigaFalta === 1 ? 'Falta 1 item' : 'Faltam ' + obrigaFalta + ' itens')
      : 'Continuar' + ic('dir', 18)) + '</button>';
  return h;
}

function passoAvarias(l) {
  const minhas = Dados.t('avarias').filter((a) => a.limpeza_id === l.id);
  let h = '<section class="fcard"><b style="font-size:17px">Achou alguma avaria?</b>'
    + '<p style="font-size:14.5px;line-height:1.5">Vidro trincado, torneira pingando, tomada solta, colchão manchado. '
    + 'Registre com foto: é o que garante a cobrança depois.</p></section>';
  if (minhas.length) {
    h += '<div class="flista">';
    minhas.forEach((a) => {
      h += '<div class="fitem"><span class="fii ' + (a.urgente ? 'vm' : 'am') + '">' + ic('alerta', 18) + '</span>'
        + '<span class="fit"><b>' + esc(a.titulo) + '</b><small>' + esc(a.categoria)
        + (a.urgente ? ' · urgente' : '') + '</small></span>'
        + (a.foto_url ? '<img src="' + esc(Fotos.url(a.foto_url)) + '" class="fitf" alt="">' : '') + '</div>';
    });
    h += '</div>';
  }
  h += '<button class="b lg" data-a="appavaria">' + ic('mais', 19) + 'Registrar avaria</button>'
    + '<button class="b pri lg" data-a="passo" data-v="6">'
    + (minhas.length ? 'Continuar' : 'Não achei nada') + ic('dir', 18) + '</button>';
  return h;
}

function passoConferir(l) {
  const ap = Dados.um('apartamentos', l.apartamento_id);
  const itens = Dados.itensDaLimpeza(l.id);
  const fotos = Dados.t('fotos').filter((f) => f.limpeza_id === l.id);
  const avarias = Dados.t('avarias').filter((a) => a.limpeza_id === l.id);
  const inicio = l.iniciada_em;
  const minutos = inicio ? Math.max(1, Math.round((Date.now() - new Date(inicio).getTime()) / 60000)) : null;

  return '<section class="fcard"><b style="font-size:17px">Apto ' + esc(ap ? ap.numero : '') + ', tudo pronto?</b>'
    + '<dl class="fres">'
    + '<div><dt>Começou</dt><dd>' + esc(horaBR(inicio) || '—') + '</dd></div>'
    + '<div><dt>Agora</dt><dd>' + horaAgora() + '</dd></div>'
    + (minutos ? '<div><dt>Durou</dt><dd>' + minutos + ' min</dd></div>' : '')
    + '<div><dt>Checklist</dt><dd>' + itens.filter((i) => i.feito).length + ' de ' + itens.length + '</dd></div>'
    + '<div><dt>Fotos</dt><dd>' + fotos.length + '</dd></div>'
    + '<div><dt>Selfie com EPI</dt><dd>' + (l.selfie_epi_url ? 'sim' : 'não') + '</dd></div>'
    + '<div><dt>Avarias</dt><dd>' + (avarias.length || 'nenhuma') + '</dd></div>'
    + '</dl></section>'
    + '<div class="fcampo"><label for="fl_obs">Quer deixar alguma observação?</label>'
    + '<textarea id="fl_obs" rows="2"></textarea></div>'
    + '<button class="b pri lg"' + (App.enviando ? ' disabled' : '') + ' data-a="finalizar">'
    + (App.enviando ? 'Finalizando…' : ic('ok', 20) + 'Finalizar a limpeza') + '</button>';
}

/* ------------------------------------------------- ações da limpeza */

async function appChegada() {
  const l = Dados.um('limpezas', App.limpeza);
  const un = Dados.unidadeDoApto(l.apartamento_id);
  let posicao = null, perto = false;
  try { posicao = await ondeEstou(); } catch (e) { /* sem gps, o trabalho segue */ }
  App.posicao = posicao;
  if (posicao && un && un.latitude && un.longitude) {
    const d = distancia(posicao.lat, posicao.lon, Number(un.latitude), Number(un.longitude));
    perto = d <= (un.raio_metros || 250);
  }
  try {
    await Dados.atualizar('limpezas', l.id, {
      status: 'andamento', iniciada_em: agoraISO(),
      local_conferido: perto,
      latitude: posicao ? posicao.lat : null,
      longitude: posicao ? posicao.lon : null,
      responsavel_id: l.responsavel_id || Sessao.perfil.id,
    });
    const ap = Dados.um('apartamentos', l.apartamento_id);
    Dados.registrar('Começou a limpeza do apto ' + (ap ? ap.numero : ''), {
      entidade: 'limpezas', entidade_id: l.id,
      unidade_id: un ? un.id : null, local_conferido: perto,
      latitude: posicao ? posicao.lat : null, longitude: posicao ? posicao.lon : null,
    });
    App.passo = 1;
    desenhar();
  } catch (e) {
    avisar('Não consegui começar', e.mensagem, 'erro');
  }
}

async function marcarItem(itemId, feito) {
  const l = Dados.um('limpezas', App.limpeza);
  try {
    await Dados.atualizar('limpeza_itens', itemId, { feito: feito, feito_em: feito ? agoraISO() : null });
    const itens = Dados.itensDaLimpeza(l.id);
    await Dados.atualizar('limpezas', l.id, { checklist_feitos: itens.filter((i) => i.feito).length });
    desenhar();
  } catch (e) {
    avisar('Não consegui marcar', e.mensagem, 'erro');
    desenhar();
  }
}

function appJanelaAvaria() {
  const l = Dados.um('limpezas', App.limpeza);
  const ap = Dados.um('apartamentos', l.apartamento_id);
  Janela.abrir('Registrar avaria',
    '<p class="lead" style="margin-top:0">Apto ' + esc(ap ? ap.numero : '') + '</p>'
    + '<form id="form"><div class="fgrid">'
    + '<div class="fcampo largo"><label for="aa_cat">Onde é<i class="ob">*</i></label><select id="aa_cat">'
    + CATEGORIAS_AVARIA.map((c) => '<option value="' + esc(c) + '">' + esc(c) + '</option>').join('') + '</select></div>'
    + '<div class="fcampo largo"><label for="aa_tit">O que houve<i class="ob">*</i></label>'
    + '<input id="aa_tit" type="text" placeholder="Ex.: vidro trincado"></div>'
    + '<div class="fcampo"><label for="aa_grav">Gravidade</label><select id="aa_grav">'
    + '<option value="baixa">Baixa</option><option value="media" selected>Média</option>'
    + '<option value="alta">Alta</option></select></div>'
    + '<label class="fcampo fsim largo"><input id="aa_urg" type="checkbox">'
    + '<span><b>Aplicar urgência na avaria</b><small>A manutenção é avisada na hora</small></span></label>'
    + '</div></form>'
    + '<button class="b lg" data-a="fotoavaria" type="button">' + ic('camera', 19) + 'Tirar foto da avaria</button>'
    + '<div id="aa_prev"></div>',
    '<button class="b" data-a="fecharjanela">Cancelar</button>'
    + '<button class="b pri" data-a="salvarappavaria">' + ic('ok', 17) + 'Registrar</button>', 560);
  App.fotoAvaria = null;
}

function fotoDaAvaria() {
  abrirCamera(false, async (arquivo) => {
    try {
      const pequena = await encolherFoto(arquivo);
      const url = await Banco.subirFoto('fotos-avarias',
        App.limpeza + '/avaria-' + Date.now() + '.jpg', pequena.blob);
      App.fotoAvaria = url;
      const prev = $('#aa_prev');
      if (prev) prev.innerHTML = '<div class="fgal"><img src="' + esc(Fotos.url(url)) + '" alt="Foto da avaria"></div>';
    } catch (e) {
      avisar('Não consegui enviar a foto', e.mensagem, 'erro');
    }
  });
}

async function salvarAppAvaria() {
  const titulo = ($('#aa_tit').value || '').trim();
  if (!titulo) { avisar('Falta dizer o que houve', '', 'atencao'); return; }
  const l = Dados.um('limpezas', App.limpeza);
  const urgente = $('#aa_urg').checked;
  try {
    const a = await Dados.inserir('avarias', {
      apartamento_id: l.apartamento_id, limpeza_id: l.id,
      categoria: $('#aa_cat').value, titulo: titulo,
      gravidade: $('#aa_grav').value, urgente: urgente, status: 'aberta',
      foto_url: App.fotoAvaria || null,
      registrado_por: Sessao.perfil.id, registrada_em: agoraISO(),
      manutencao_avisada_em: urgente ? agoraISO() : null,
    });
    await Dados.inserir('avaria_eventos', {
      avaria_id: a.id, tipo: 'registrada', descricao: titulo, por: Sessao.perfil.id,
    });
    if (urgente) {
      await Dados.inserir('avaria_eventos', {
        avaria_id: a.id, tipo: 'avisada', descricao: 'Urgência aplicada pela equipe de limpeza', por: Sessao.perfil.id,
      });
    }
    await Dados.atualizar('limpezas', l.id, {
      avarias_abertas: Dados.t('avarias').filter((x) => x.limpeza_id === l.id).length,
    });
    Dados.registrar('Registrou avaria: ' + titulo, { entidade: 'avarias', entidade_id: a.id });
    App.fotoAvaria = null;
    Janela.fechar();
    avisar('Avaria registrada', urgente ? 'A manutenção foi avisada.' : '', 'ok');
    desenhar();
  } catch (e) {
    avisar('Não consegui registrar', e.mensagem, 'erro');
  }
}

async function finalizarLimpeza() {
  const l = Dados.um('limpezas', App.limpeza);
  App.enviando = true; desenhar();
  try {
    const obs = $('#fl_obs') ? ($('#fl_obs').value || '').trim() : '';
    const minutos = l.iniciada_em
      ? Math.max(1, Math.round((Date.now() - new Date(l.iniciada_em).getTime()) / 60000)) : null;
    await Dados.atualizar('limpezas', l.id, {
      status: 'concluida', finalizada_em: agoraISO(), duracao_minutos: minutos,
      observacoes: obs || null, responsavel_id: l.responsavel_id || Sessao.perfil.id,
    });
    /* O apartamento limpo libera os leitos que estavam em limpeza. */
    for (const q of Dados.quartosDo(l.apartamento_id)) {
      for (const leito of Dados.leitosDo(q.id)) {
        if (leito.situacao === 'limpeza') {
          await Dados.atualizar('leitos', leito.id, { situacao: 'livre', situacao_desde: agoraISO() });
        }
      }
    }
    const ap = Dados.um('apartamentos', l.apartamento_id);
    const un = Dados.unidadeDoApto(l.apartamento_id);
    Dados.registrar('Concluiu a limpeza do apto ' + (ap ? ap.numero : ''), {
      entidade: 'limpezas', entidade_id: l.id, unidade_id: un ? un.id : null,
    });
    App.enviando = false;
    App.limpeza = null; App.passo = 0;
    avisar('Limpeza concluída', 'Apto ' + (ap ? ap.numero : '') + ' liberado.', 'ok');
    desenhar();
  } catch (e) {
    App.enviando = false;
    avisar('Não consegui finalizar', e.mensagem, 'erro');
    desenhar();
  }
}

/* ============================================================ insumos no app */

function appInsumos() {
  const un = Sessao.perfil.unidade_padrao_id ? Dados.um('unidades', Sessao.perfil.unidade_padrao_id) : Dados.ativos('unidades')[0];
  const insumos = Dados.ativos('insumos');
  const meus = Dados.t('pedidos_insumo').filter((p) => p.solicitante_id === Sessao.perfil.id).slice(0, 5);
  const total = Object.values(App.pedido).reduce((s, n) => s + n, 0);

  let h = appCabeca('Insumos', 'Peça o que está acabando');
  h += '<div class="fscroll">';
  if (!insumos.length) {
    h += vazio('Nenhum insumo cadastrado', 'O administrador ainda não montou a lista de produtos.');
    return h + '</div>';
  }
  h += '<div class="flista">';
  insumos.forEach((i) => {
    const saldo = un ? Dados.saldo(un.id, i.id) : 0;
    const linha = un ? Dados.linhaEstoque(un.id, i.id) : null;
    const falta = linha && Number(linha.minimo) > 0 && saldo <= Number(linha.minimo);
    const q = App.pedido[i.id] || 0;
    h += '<div class="insrow"><div class="inst"><b>' + esc(i.nome) + '</b>'
      + '<small class="cap">' + esc(i.unidade_medida) + ' · em estoque: ' + num(saldo, 0)
      + (falta ? ' · <b style="color:var(--vm)">acabando</b>' : '') + '</small></div>'
      + '<div class="qtd"><button data-a="qtd" data-v="' + i.id + ':-1"' + (q ? '' : ' disabled') + ' aria-label="Menos">'
      + ic('menos', 16) + '</button><b class="num">' + q + '</b>'
      + '<button data-a="qtd" data-v="' + i.id + ':1" aria-label="Mais">' + ic('mais', 16) + '</button></div></div>';
  });
  h += '</div>';
  h += '<button class="b pri lg"' + (total ? '' : ' disabled') + ' data-a="enviarpedido">'
    + ic('enviar', 19) + (total ? 'Enviar pedido de ' + total + ' item' + (total > 1 ? 's' : '') : 'Escolha o que precisa') + '</button>';

  if (meus.length) {
    h += '<section class="fcard"><b>Meus últimos pedidos</b><div>';
    meus.forEach((p) => {
      const kst = { pendente: 'am', aprovado: 'az', comprado: 'az', entregue: 'vd', recusado: 'vm' }[p.status] || '';
      h += '<div style="display:flex;gap:10px;align-items:center;padding:7px 0;border-top:1px solid var(--lin2)">'
        + chip({ pendente: 'Esperando', aprovado: 'Aprovado', comprado: 'Comprado', entregue: 'Entregue', recusado: 'Recusado' }[p.status] || p.status, kst)
        + '<small class="cap">' + esc(dataHoraBR(p.criado_em)) + ', ' + Dados.itensDoPedido(p.id).length + ' itens</small></div>';
    });
    h += '</div></section>';
  }
  return h + '</div>';
}

async function enviarPedido() {
  const un = Sessao.perfil.unidade_padrao_id ? Dados.um('unidades', Sessao.perfil.unidade_padrao_id) : Dados.ativos('unidades')[0];
  if (!un) { avisar('Sem unidade', 'O seu perfil não está ligado a uma unidade.', 'atencao'); return; }
  const itens = Object.keys(App.pedido).filter((k) => App.pedido[k] > 0);
  if (!itens.length) return;
  try {
    const p = await Dados.inserir('pedidos_insumo', {
      unidade_id: un.id, solicitante_id: Sessao.perfil.id, status: 'pendente',
    });
    for (const id of itens) {
      await Dados.inserir('pedido_itens', { pedido_id: p.id, insumo_id: id, quantidade: App.pedido[id] });
    }
    Dados.registrar('Pediu ' + itens.length + ' insumos', {
      entidade: 'pedidos_insumo', entidade_id: p.id, unidade_id: un.id,
    });
    App.pedido = {};
    avisar('Pedido enviado', 'A administração vê o pedido na hora.', 'ok');
    desenhar();
  } catch (e) {
    avisar('Não consegui enviar', e.mensagem, 'erro');
  }
}

/* ============================================================ avarias no app */

function appAvarias() {
  const minhas = Dados.t('avarias')
    .filter((a) => a.registrado_por === Sessao.perfil.id)
    .slice(0, 30);
  let h = appCabeca('Avarias', 'O que você registrou');
  h += '<div class="fscroll">';
  if (!minhas.length) {
    h += vazio('Você ainda não registrou avarias',
      'Durante a limpeza, no passo de avarias, dá para registrar com foto.');
  } else {
    h += '<div class="flista">';
    minhas.forEach((a) => {
      const ap = Dados.um('apartamentos', a.apartamento_id);
      const st = ST_AVARIA[a.status] || ST_AVARIA.aberta;
      h += '<div class="fitem"><span class="fii ' + (a.urgente && a.status !== 'resolvida' ? 'vm' : st.k) + '">'
        + ic('alerta', 18) + '</span>'
        + '<span class="fit"><b>' + esc(a.titulo) + '</b>'
        + '<small>Apto ' + esc(ap ? ap.numero : '') + ' · ' + esc(dataBR(a.registrada_em)) + '</small></span>'
        + chip(st.r, st.k) + '</div>';
    });
    h += '</div>';
  }
  return h + '</div>';
}

/* ============================================================ perfil */

function appPerfil() {
  const p = Sessao.perfil;
  const papel = PAPEIS.find((x) => x[0] === p.papel);
  const un = p.unidade_padrao_id ? Dados.um('unidades', p.unidade_padrao_id) : null;
  const pend = Fila.pendentes();

  let h = appCabeca('Meu perfil', '');
  h += '<div class="fscroll"><section class="fcard" style="align-items:center;text-align:center">'
    + av(p.nome, 'lg') + '<b style="font-size:19px;font-weight:700">' + esc(p.nome) + '</b>'
    + '<span class="cap">' + esc(papel ? papel[1] : p.papel) + (un ? ' · ' + esc(un.nome) : '') + '</span></section>'
    + '<section class="fcard"><dl class="fres">'
    + '<div><dt>Entra com</dt><dd>' + esc(comoEntra(p.email)) + '</dd></div>'
    + (p.hora_inicio ? '<div><dt>Horário do app</dt><dd>' + esc(Sessao.janela()) + '</dd></div>' : '')
    + '<div><dt>Agora são</dt><dd>' + horaAgora() + '</dd></div>'
    + '<div><dt>Esperando internet</dt><dd>' + (pend ? pend + ' registro' + (pend > 1 ? 's' : '') : 'nada') + '</dd></div>'
    + '<div><dt>Conexão</dt><dd>' + (navigator.onLine ? 'conectado' : 'sem internet') + '</dd></div>'
    + '</dl></section>';
  if (pend) {
    h += '<button class="b lg" data-a="enviarfila">' + ic('sync', 18) + 'Tentar enviar agora</button>';
  }
  h += '<button class="b lg" data-a="trocarsenha">' + ic('cadeado', 18) + 'Trocar minha senha</button>'
    + '<button class="b lg" data-a="sair">' + ic('sair', 18) + 'Sair do app</button>';
  return h + '</div>';
}
