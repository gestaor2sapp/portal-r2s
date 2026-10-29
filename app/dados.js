/* ============================================================
   PORTAL R2S HOSPEDAGEM — DADOS
   Carrega o que está no banco, monta as ligações entre as
   tabelas e grava de volta. Começa vazio: o que aparece na
   tela é o que foi cadastrado.
   ============================================================ */
'use strict';

const Dados = {

  /* Tudo começa vazio. Nada de exemplo. */
  cache: {
    perfis: [], empresas: [], centros_custo: [], contratos: [],
    unidades: [], apartamentos: [], quartos: [], leitos: [],
    hospedes: [], estadias: [], limpezas: [], limpeza_itens: [],
    checklist_modelo: [], fotos: [], avarias: [], insumos: [],
    estoque: [], pedidos_insumo: [], pedido_itens: [],
    medicoes: [], registro_atividades: [],
  },

  carregadoEm: null,
  carregando: false,

  /* ---------------------------------------------------------
     O que cada papel precisa ler. A camareira não baixa a
     folha inteira da empresa: só o que o app dela usa.
     --------------------------------------------------------- */
  listaPara(papel) {
    const base = [
      ['unidades', { ordem: 'nome' }],
      ['apartamentos', { ordem: 'numero' }],
      ['quartos', { ordem: 'numero' }],
      ['leitos', { ordem: 'numero' }],
      ['empresas', { ordem: 'nome' }],
      ['centros_custo', { ordem: 'codigo' }],
      ['perfis', { ordem: 'nome' }],
      ['checklist_modelo', { ordem: 'ordem', limite: 200 }],
      ['insumos', { ordem: 'nome' }],
      ['estoque', {}],
      ['avarias', { ordem: 'registrada_em.desc', limite: 400 }],
      ['limpezas', { ordem: 'criado_em.desc', limite: 400 }],
      ['limpeza_itens', { limite: 4000 }],
      ['pedidos_insumo', { ordem: 'criado_em.desc', limite: 200 }],
      ['pedido_itens', { limite: 1000 }],
      ['hospedes', { ordem: 'nome', limite: 2000 }],
      ['estadias', { ordem: 'criado_em.desc', limite: 3000 }],
    ];
    if (papel === 'camareira') {
      return base.filter(([t]) => [
        'unidades', 'apartamentos', 'quartos', 'leitos', 'perfis',
        'checklist_modelo', 'limpezas', 'limpeza_itens', 'avarias',
        'insumos', 'estoque', 'pedidos_insumo', 'pedido_itens',
      ].includes(t));
    }
    if (papel === 'master' || papel === 'administrativo') {
      return base.concat([
        ['contratos', { ordem: 'inicio.desc' }],
        ['medicoes', { ordem: 'periodo_inicio.desc', limite: 300 }],
        ['registro_atividades', { ordem: 'em.desc', limite: 300 }],
      ]);
    }
    return base;
  },

  async carregar() {
    if (this.carregando) return;
    this.carregando = true;
    const papel = Sessao.papel();
    const alvos = this.listaPara(papel);
    const falhas = [];
    await Promise.all(alvos.map(async ([tabela, filtros]) => {
      try {
        this.cache[tabela] = await Banco.listar(tabela, filtros);
      } catch (e) {
        /* Uma tabela negada pela regra de acesso não derruba o resto. */
        this.cache[tabela] = this.cache[tabela] || [];
        if (e.codigo === 'semRede') falhas.push(tabela);
      }
    }));
    this.indexar();
    this.carregadoEm = new Date();
    this.carregando = false;
    return { falhas: falhas };
  },

  async recarregarTabela(tabela) {
    const alvo = this.listaPara(Sessao.papel()).find(([t]) => t === tabela);
    this.cache[tabela] = await Banco.listar(tabela, alvo ? alvo[1] : {});
    this.indexar();
  },

  /* ---------------------------------------------------------
     Índices: achar por id sem varrer a lista toda
     --------------------------------------------------------- */
  idx: {},

  indexar() {
    this.idx = {};
    Object.keys(this.cache).forEach((t) => {
      const m = {};
      (this.cache[t] || []).forEach((r) => { if (r && r.id) m[r.id] = r; });
      this.idx[t] = m;
    });
  },

  t(tabela) { return this.cache[tabela] || []; },
  ativos(tabela) { return this.t(tabela).filter((r) => r.ativo !== false); },
  um(tabela, id) { return (this.idx[tabela] || {})[id] || null; },
  nomeDe(tabela, id, campo) {
    const r = this.um(tabela, id);
    return r ? (r[campo || 'nome'] || '') : '';
  },

  /* ---------------------------------------------------------
     Gravar. Se a internet estiver fora, entra na fila.
     --------------------------------------------------------- */
  async inserir(tabela, registro) {
    if (!navigator.onLine) {
      Fila.juntar({ tipo: 'inserir', tabela: tabela, dados: registro });
      const local = Object.assign({ id: uuidLocal(), _pendente: true }, registro);
      this.cache[tabela] = (this.cache[tabela] || []).concat([local]);
      this.indexar();
      return local;
    }
    const r = await Banco.inserir(tabela, registro);
    if (r) {
      this.cache[tabela] = (this.cache[tabela] || []).concat([r]);
      this.indexar();
    }
    return r;
  },

  async atualizar(tabela, id, campos) {
    if (!navigator.onLine) {
      Fila.juntar({ tipo: 'atualizar', tabela: tabela, id: id, dados: campos });
      const r = this.um(tabela, id);
      if (r) Object.assign(r, campos, { _pendente: true });
      return r;
    }
    const r = await Banco.atualizar(tabela, id, campos);
    if (r) {
      const i = (this.cache[tabela] || []).findIndex((x) => x.id === id);
      if (i >= 0) this.cache[tabela][i] = r; else this.cache[tabela].push(r);
      this.indexar();
    }
    return r;
  },

  /* Nada é apagado de verdade: fica inativo e some das listas. */
  async desativar(tabela, id) { return this.atualizar(tabela, id, { ativo: false }); },
  async reativar(tabela, id) { return this.atualizar(tabela, id, { ativo: true }); },

  /* ---------------------------------------------------------
     Registro de atividades
     --------------------------------------------------------- */
  registrar(acao, extra) {
    const linha = Object.assign({
      usuario_id: Sessao.perfil ? Sessao.perfil.id : null,
      usuario_nome: Sessao.nome(),
      acao: acao,
      /* De onde veio: quem decide é quem está usando, não o tamanho
         da tela. A equipe de campo só tem o app — mesmo se abrir num
         computador de tela grande, o registro tem que dizer "app". */
      origem: (Sessao.eCampo() || Tela.atual === 'app') ? 'app' : 'portal',
      em: agoraISO(),
    }, extra || {});
    /* Sem pedir a linha de volta: ver o comentário em Banco.inserir.
       Sem isso, nada que a equipe de campo faz entra no registro.  */
    const op = { tipo: 'inserir', tabela: 'registro_atividades', dados: linha,
                 opcoes: { semVolta: true } };
    if (!navigator.onLine) { Fila.juntar(op); return; }
    Banco.inserir('registro_atividades', linha, { semVolta: true })
      .then(() => { this.cache.registro_atividades = [linha].concat(this.cache.registro_atividades || []); })
      .catch((e) => {
        /* O registro é prova. Se não entrou, ou espera na fila ou
           aparece no console — o que não pode é sumir calado.      */
        console.error('Portal R2S — não consegui gravar no registro:', acao, e);
        Fila.juntar(op);
      });
  },

  /* =========================================================
     LIGAÇÕES ENTRE AS TABELAS
     Tudo que a tela precisa saber sobre um leito, um apartamento
     ou uma unidade sai daqui, não de dado solto na tela.
     ========================================================= */

  aptosDa(unidadeId) {
    return this.ativos('apartamentos')
      .filter((a) => a.unidade_id === unidadeId)
      .sort((a, b) => String(a.numero).localeCompare(String(b.numero), 'pt-BR', { numeric: true }));
  },

  quartosDo(aptoId) {
    return this.ativos('quartos').filter((q) => q.apartamento_id === aptoId)
      .sort((a, b) => a.numero - b.numero);
  },

  leitosDo(quartoId) {
    return this.ativos('leitos').filter((l) => l.quarto_id === quartoId)
      .sort((a, b) => a.numero - b.numero);
  },

  /* Todos os leitos de uma unidade, já com apartamento e quarto. */
  leitosDa(unidadeId) {
    const saida = [];
    this.aptosDa(unidadeId).forEach((ap) => {
      this.quartosDo(ap.id).forEach((q) => {
        this.leitosDo(q.id).forEach((l) => {
          saida.push(Object.assign({}, l, {
            apto: ap, quarto: q, unidade_id: unidadeId,
            rotulo: 'Apto ' + ap.numero + ', quarto ' + q.numero + ', leito ' + l.numero,
            rotuloCurto: ap.numero + '-' + q.numero + '-' + l.numero,
          }));
        });
      });
    });
    return saida;
  },

  /* Contexto de um leito solto (quando só se tem o id). */
  contexto(leitoId) {
    const l = this.um('leitos', leitoId);
    if (!l) return null;
    const q = this.um('quartos', l.quarto_id);
    const ap = q ? this.um('apartamentos', q.apartamento_id) : null;
    const u = ap ? this.um('unidades', ap.unidade_id) : null;
    return {
      leito: l, quarto: q, apto: ap, unidade: u,
      rotulo: ap ? 'Apto ' + ap.numero + ', quarto ' + (q ? q.numero : '?') + ', leito ' + l.numero : 'Leito ' + l.numero,
    };
  },

  unidadeDoApto(aptoId) {
    const ap = this.um('apartamentos', aptoId);
    return ap ? this.um('unidades', ap.unidade_id) : null;
  },

  /* Estadia que está ocupando um leito agora. */
  estadiaDoLeito(leitoId) {
    return this.t('estadias').find((e) => e.leito_id === leitoId && e.status === 'ativa') || null;
  },

  /* Contagem de uma unidade, do jeito que a tela mostra. */
  contagem(unidadeId) {
    const leitos = this.leitosDa(unidadeId);
    const c = { total: leitos.length, ocupado: 0, livre: 0, limpeza: 0, bloqueado: 0, reservado: 0 };
    leitos.forEach((l) => { if (c[l.situacao] !== undefined) c[l.situacao]++; });
    c.pct = c.total ? Math.round((c.ocupado / c.total) * 100) : 0;
    return c;
  },

  contagemGeral() {
    const c = { total: 0, ocupado: 0, livre: 0, limpeza: 0, bloqueado: 0, reservado: 0 };
    this.ativos('unidades').forEach((u) => {
      const x = this.contagem(u.id);
      Object.keys(c).forEach((k) => { c[k] += x[k] || 0; });
    });
    c.pct = c.total ? Math.round((c.ocupado / c.total) * 100) : 0;
    return c;
  },

  /* ---------------------------------------------------------
     Estoque e insumos
     --------------------------------------------------------- */
  saldo(unidadeId, insumoId) {
    const e = this.t('estoque').find((x) => x.unidade_id === unidadeId && x.insumo_id === insumoId);
    return e ? Number(e.saldo) : 0;
  },
  linhaEstoque(unidadeId, insumoId) {
    return this.t('estoque').find((x) => x.unidade_id === unidadeId && x.insumo_id === insumoId) || null;
  },
  abaixoDoMinimo(unidadeId) {
    return this.t('estoque').filter((e) =>
      (!unidadeId || e.unidade_id === unidadeId) && Number(e.saldo) <= Number(e.minimo) && Number(e.minimo) > 0
    ).length;
  },
  itensDoPedido(pedidoId) {
    return this.t('pedido_itens').filter((i) => i.pedido_id === pedidoId);
  },

  /* ---------------------------------------------------------
     Limpeza
     --------------------------------------------------------- */
  itensDaLimpeza(limpezaId) {
    return this.t('limpeza_itens').filter((i) => i.limpeza_id === limpezaId)
      .sort((a, b) => (a.ordem || 0) - (b.ordem || 0));
  },
  limpezasAbertas(unidadeId) {
    return this.t('limpezas').filter((l) => {
      if (l.status === 'concluida' || l.status === 'cancelada') return false;
      if (!unidadeId) return true;
      const u = this.unidadeDoApto(l.apartamento_id);
      return u && u.id === unidadeId;
    });
  },
  minhasLimpezas() {
    const eu = Sessao.perfil ? Sessao.perfil.id : null;
    return this.t('limpezas').filter((l) =>
      (l.status === 'pendente' || l.status === 'andamento') &&
      (!l.responsavel_id || l.responsavel_id === eu)
    ).sort((a, b) => (b.prioridade ? 1 : 0) - (a.prioridade ? 1 : 0));
  },

  /* ---------------------------------------------------------
     Avarias
     --------------------------------------------------------- */
  avariasAbertas(unidadeId) {
    return this.t('avarias').filter((a) => {
      if (a.status === 'resolvida' || a.status === 'cancelada') return false;
      if (!unidadeId) return true;
      const u = this.unidadeDoApto(a.apartamento_id);
      return u && u.id === unidadeId;
    });
  },

  /* ---------------------------------------------------------
     Medição: conta as diárias de um período, pela regra do
     contrato. É o número que vira boletim.
     --------------------------------------------------------- */
  contratoDa(empresaId) {
    return this.ativos('contratos')
      .filter((c) => c.empresa_id === empresaId)
      .sort((a, b) => String(b.inicio).localeCompare(String(a.inicio)))[0] || null;
  },

  diarias(estadia, de, ate, contrato) {
    const c = contrato || {};
    const entrada = diaDe(estadia.entrada_em || estadia.entrada_prevista);
    const saida = diaDe(estadia.saida_em || estadia.saida_prevista);
    if (!entrada) return 0;
    const ini = entrada > de ? entrada : de;
    const fimReal = saida && saida < ate ? saida : ate;
    if (ini > fimReal) return 0;
    let d = diasEntre(ini, fimReal);
    /* Conta o dia da entrada; o da saída só se o contrato mandar. */
    if (c.conta_dia_entrada !== false && entrada >= de) d += 1;
    if (c.conta_dia_saida && saida && saida <= ate) d += 0; /* já contado acima */
    else if (!c.conta_dia_saida && saida && saida <= ate && d > 0) d -= 0;
    return Math.max(0, d);
  },

  medicao(empresaId, centroCustoId, de, ate) {
    const contrato = this.contratoDa(empresaId);
    const tarifa = contrato ? Number(contrato.tarifa_diaria || 0) : 0;
    const itens = [];
    this.t('estadias').forEach((e) => {
      if (e.empresa_id !== empresaId) return;
      if (centroCustoId && e.centro_custo_id !== centroCustoId) return;
      if (e.status === 'cancelada') return;
      const d = this.diarias(e, de, ate, contrato);
      if (!d) return;
      const ctx = this.contexto(e.leito_id) || {};
      const h = this.um('hospedes', e.hospede_id) || {};
      itens.push({
        estadia_id: e.id,
        hospede_nome: h.nome || 'Hóspede',
        hospede_cpf: h.cpf || '',
        apartamento: ctx.apto ? ctx.apto.numero : '',
        quarto: ctx.quarto ? String(ctx.quarto.numero) : '',
        entrada: diaDe(e.entrada_em || e.entrada_prevista),
        saida: diaDe(e.saida_em || e.saida_prevista),
        diarias: d,
        tarifa: tarifa,
        valor: d * tarifa,
        tipo: 'diaria',
      });
    });
    itens.sort((a, b) => String(a.apartamento).localeCompare(String(b.apartamento), 'pt-BR', { numeric: true }));
    const avarias = this.t('avarias').filter((a) =>
      a.cobravel && a.empresa_cobranca_id === empresaId && a.valor_cobrado &&
      diaDe(a.registrada_em) >= de && diaDe(a.registrada_em) <= ate
    ).map((a) => ({
      avaria_id: a.id, hospede_nome: a.titulo, diarias: 0, tarifa: null,
      valor: Number(a.valor_cobrado), tipo: 'avaria', descricao: a.descricao,
      apartamento: (this.um('apartamentos', a.apartamento_id) || {}).numero || '',
    }));
    const somaDiarias = itens.reduce((s, i) => s + i.diarias, 0);
    const valorDiarias = itens.reduce((s, i) => s + i.valor, 0);
    const valorAvarias = avarias.reduce((s, i) => s + i.valor, 0);
    return {
      contrato: contrato, tarifa: tarifa, itens: itens, avarias: avarias,
      diarias: somaDiarias,
      hospedes: new Set(itens.map((i) => i.hospede_nome)).size,
      valor_diarias: valorDiarias,
      valor_avarias: valorAvarias,
      valor_total: valorDiarias + valorAvarias,
    };
  },

  /* As duas quinzenas do mês, pela regra do contrato. */
  quinzenas(ano, mes, corte) {
    const c = corte || 15;
    const ultimo = new Date(Date.UTC(ano, mes, 0)).getUTCDate();
    const m = p2(mes);
    return [
      { rotulo: '1ª quinzena', de: ano + '-' + m + '-01', ate: ano + '-' + m + '-' + p2(c) },
      { rotulo: '2ª quinzena', de: ano + '-' + m + '-' + p2(c + 1), ate: ano + '-' + m + '-' + p2(ultimo) },
    ];
  },

  vazio() {
    return this.ativos('unidades').length === 0 && this.ativos('empresas').length === 0;
  },
};
