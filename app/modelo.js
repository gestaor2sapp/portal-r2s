/* ============================================================
   PORTAL R2S HOSPEDAGEM — MODELO DOS CADASTROS
   Cada cadastro é descrito uma vez aqui, campo por campo, na
   mesma ordem das tabelas do banco. A lista, o formulário, a
   validação e a gravação saem todos daqui — por isso não há
   como faltar campo numa tela e sobrar no banco.
   ------------------------------------------------------------
   t: texto area numero inteiro dinheiro data hora sim lista
      rel cor email telefone cpf cnpj cep uf dias
   ob: obrigatório   so: só para este papel   dica: ajuda
   ============================================================ */
'use strict';

const UFS = ['AC','AL','AM','AP','BA','CE','DF','ES','GO','MA','MG','MS','MT',
  'PA','PB','PE','PI','PR','RJ','RN','RO','RR','RS','SC','SE','SP','TO'];

const PAPEIS = [
  ['master', 'Master', 'Vê tudo, inclusive valores e faturamento'],
  ['administrativo', 'Administrativo', 'Gere quartos, limpeza e avarias. Não vê valores'],
  ['operador', 'Operador de campo', 'Entrada, saída e conferência pelo celular'],
  ['camareira', 'Equipe de limpeza', 'App da limpeza, com trava de horário'],
  ['manutencao', 'Manutenção', 'Acompanha e resolve avarias'],
  ['contratante', 'Contratante', 'A empresa cliente, só o que é dela'],
];

const MODELO = {

  /* ------------------------------------------------ empresas */
  empresas: {
    titulo: 'Empresa', plural: 'Empresas', icone: 'predio',
    sub: 'Quem contrata a hospedagem e recebe o boletim.',
    escrita: ['master', 'administrativo'],
    busca: ['nome', 'razao_social', 'cnpj'],
    colunas: [
      { c: 'nome', r: 'Empresa', principal: true, cor: 'cor' },
      { c: 'cnpj', r: 'CNPJ', f: 'cnpj' },
      { c: 'contato_nome', r: 'Contato' },
      { c: 'contato_telefone', r: 'Telefone', f: 'telefone' },
    ],
    grupos: [
      { t: 'Identificação', campos: [
        { c: 'nome', r: 'Nome curto', t: 'texto', ob: true, dica: 'Como aparece nas telas e no quadro de ocupação' },
        { c: 'razao_social', r: 'Razão social', t: 'texto' },
        { c: 'cnpj', r: 'CNPJ', t: 'cnpj' },
        { c: 'inscricao_estadual', r: 'Inscrição estadual', t: 'texto' },
        { c: 'inscricao_municipal', r: 'Inscrição municipal', t: 'texto' },
        { c: 'cor', r: 'Cor no quadro', t: 'cor', pad: '#5E646B', dica: 'Para reconhecer a empresa de longe no quadro de leitos' },
      ] },
      { t: 'Contato', campos: [
        { c: 'contato_nome', r: 'Pessoa de contato', t: 'texto' },
        { c: 'contato_cargo', r: 'Cargo', t: 'texto' },
        { c: 'contato_email', r: 'E-mail', t: 'email' },
        { c: 'contato_telefone', r: 'Telefone', t: 'telefone' },
        { c: 'financeiro_email', r: 'E-mail do financeiro', t: 'email', dica: 'Para onde vai o boletim de medição' },
      ] },
      { t: 'Endereço', campos: [
        { c: 'endereco_cep', r: 'CEP', t: 'cep' },
        { c: 'endereco_logradouro', r: 'Logradouro', t: 'texto', largo: true },
        { c: 'endereco_numero', r: 'Número', t: 'texto' },
        { c: 'endereco_complemento', r: 'Complemento', t: 'texto' },
        { c: 'endereco_bairro', r: 'Bairro', t: 'texto' },
        { c: 'endereco_cidade', r: 'Cidade', t: 'texto' },
        { c: 'endereco_uf', r: 'UF', t: 'uf' },
      ] },
      { t: 'Outros', campos: [
        { c: 'particular', r: 'Hóspede particular', t: 'sim', dica: 'Marque quando é pessoa física pagando direto, sem contrato de empresa' },
        { c: 'ativo', r: 'Ativa', t: 'sim', pad: true },
        { c: 'observacoes', r: 'Observações', t: 'area', largo: true },
      ] },
    ],
  },

  /* ------------------------------------------- centros_custo */
  centros_custo: {
    titulo: 'Centro de custo', plural: 'Centros de custo', icone: 'etiqueta',
    sub: 'A obra ou o contrato dentro da empresa. É por aqui que o boletim é separado.',
    escrita: ['master', 'administrativo'],
    busca: ['codigo', 'nome', 'obra'],
    colunas: [
      { c: 'codigo', r: 'Código', principal: true },
      { c: 'nome', r: 'Nome' },
      { c: 'empresa_id', r: 'Empresa', rel: 'empresas' },
      { c: 'responsavel', r: 'Responsável' },
    ],
    grupos: [
      { t: 'Identificação', campos: [
        { c: 'empresa_id', r: 'Empresa', t: 'rel', rel: 'empresas', ob: true },
        { c: 'codigo', r: 'Código', t: 'texto', ob: true, dica: 'O mesmo código que a empresa usa na nota. Ex.: EF-220, 1042' },
        { c: 'nome', r: 'Nome', t: 'texto', ob: true, dica: 'Ex.: Terminal Imbetiba' },
        { c: 'obra', r: 'Obra', t: 'texto' },
      ] },
      { t: 'Responsável', campos: [
        { c: 'responsavel', r: 'Nome', t: 'texto' },
        { c: 'responsavel_email', r: 'E-mail', t: 'email' },
        { c: 'responsavel_telefone', r: 'Telefone', t: 'telefone' },
      ] },
      { t: 'Outros', campos: [
        { c: 'ativo', r: 'Ativo', t: 'sim', pad: true },
        { c: 'observacoes', r: 'Observações', t: 'area', largo: true },
      ] },
    ],
  },

  /* ------------------------------------------------ contratos */
  contratos: {
    titulo: 'Contrato', plural: 'Contratos', icone: 'contrato',
    sub: 'A tarifa e as regras de contagem da diária. Só o master vê e edita.',
    escrita: ['master'], leitura: ['master'],
    busca: ['numero'],
    colunas: [
      { c: 'empresa_id', r: 'Empresa', rel: 'empresas', principal: true },
      { c: 'numero', r: 'Número' },
      { c: 'tarifa_diaria', r: 'Diária', f: 'dinheiro' },
      { c: 'modo_cobranca', r: 'Cobrança por' },
      { c: 'inicio', r: 'Início', f: 'data' },
    ],
    grupos: [
      { t: 'O contrato', campos: [
        { c: 'empresa_id', r: 'Empresa', t: 'rel', rel: 'empresas', ob: true },
        { c: 'numero', r: 'Número do contrato', t: 'texto' },
        { c: 'inicio', r: 'Início', t: 'data', ob: true },
        { c: 'fim', r: 'Fim', t: 'data', dica: 'Deixe vazio se for por prazo indeterminado' },
        { c: 'arquivo_url', r: 'Link do PDF assinado', t: 'texto', largo: true },
      ] },
      { t: 'Como cobra', campos: [
        { c: 'modo_cobranca', r: 'Cobrança por', t: 'lista', ob: true, pad: 'leito',
          op: [['leito', 'Leito (cada cama ocupada)'], ['quarto', 'Quarto inteiro'], ['apartamento', 'Apartamento inteiro']],
          dica: 'Esta é a decisão que muda todo o cálculo do boletim' },
        { c: 'tarifa_diaria', r: 'Diária', t: 'dinheiro', ob: true },
        { c: 'tarifa_fim_semana', r: 'Diária de fim de semana', t: 'dinheiro', dica: 'Deixe vazio se for a mesma' },
        { c: 'minimo_garantido', r: 'Mínimo garantido', t: 'inteiro', dica: 'Leitos pagos mesmo vazios' },
      ] },
      { t: 'Regras da diária', campos: [
        { c: 'conta_dia_entrada', r: 'Conta o dia da entrada', t: 'sim', pad: true },
        { c: 'conta_dia_saida', r: 'Conta o dia da saída', t: 'sim', pad: false },
        { c: 'cobra_no_show', r: 'Cobra quando o hóspede não aparece', t: 'sim', pad: false },
        { c: 'cobra_cama_reservada', r: 'Cobra a cama guardada na folga', t: 'sim', pad: false,
          dica: 'Quando o funcionário sai de folga e a cama fica reservada para ele' },
      ] },
      { t: 'Fechamento', campos: [
        { c: 'dia_corte_1', r: 'Primeiro corte', t: 'inteiro', pad: 15, dica: 'Dia do mês que fecha a 1ª quinzena' },
        { c: 'dia_corte_2', r: 'Segundo corte', t: 'inteiro', dica: 'Deixe vazio para o último dia do mês' },
        { c: 'prazo_boletim_dias', r: 'Prazo do boletim', t: 'inteiro', pad: 3, dica: 'Dias úteis para a empresa aprovar' },
        { c: 'aprovador_nome', r: 'Quem aprova', t: 'texto' },
        { c: 'aprovador_email', r: 'E-mail de quem aprova', t: 'email' },
      ] },
      { t: 'Reajuste', campos: [
        { c: 'reajuste_indice', r: 'Índice', t: 'lista', op: [['', 'Sem reajuste'], ['IPCA', 'IPCA'], ['IGP-M', 'IGP-M'], ['INPC', 'INPC']] },
        { c: 'reajuste_mes', r: 'Mês do reajuste', t: 'inteiro' },
      ] },
      { t: 'Outros', campos: [
        { c: 'ativo', r: 'Vigente', t: 'sim', pad: true },
        { c: 'observacoes', r: 'Observações', t: 'area', largo: true },
      ] },
    ],
  },

  /* ------------------------------------------------- unidades */
  unidades: {
    titulo: 'Unidade', plural: 'Unidades', icone: 'predio',
    sub: 'O alojamento. É dentro dele que ficam os apartamentos.',
    escrita: ['master', 'administrativo'],
    busca: ['nome', 'cidade'],
    colunas: [
      { c: 'nome', r: 'Unidade', principal: true },
      { c: 'cidade', r: 'Cidade' },
      { c: 'uf', r: 'UF' },
      { c: '_leitos', r: 'Leitos', calculado: true },
    ],
    grupos: [
      { t: 'Identificação', campos: [
        { c: 'nome', r: 'Nome', t: 'texto', ob: true, dica: 'Ex.: Residencial Imbetiba' },
        { c: 'cidade', r: 'Cidade', t: 'texto', ob: true },
        { c: 'uf', r: 'UF', t: 'uf', ob: true },
        { c: 'telefone', r: 'Telefone da unidade', t: 'telefone' },
        { c: 'responsavel_id', r: 'Responsável', t: 'rel', rel: 'perfis', campo: 'nome' },
      ] },
      { t: 'Endereço', campos: [
        { c: 'endereco_cep', r: 'CEP', t: 'cep' },
        { c: 'endereco_logradouro', r: 'Logradouro', t: 'texto', largo: true },
        { c: 'endereco_numero', r: 'Número', t: 'texto' },
        { c: 'endereco_complemento', r: 'Complemento', t: 'texto' },
        { c: 'endereco_bairro', r: 'Bairro', t: 'texto' },
        { c: 'ponto_referencia', r: 'Ponto de referência', t: 'texto', largo: true },
      ] },
      { t: 'Conferência de chegada', dica: 'Usado para confirmar que a equipe está mesmo na unidade quando registra a limpeza.', campos: [
        { c: 'latitude', r: 'Latitude', t: 'numero' },
        { c: 'longitude', r: 'Longitude', t: 'numero' },
        { c: 'raio_metros', r: 'Tolerância em metros', t: 'inteiro', pad: 250 },
      ] },
      { t: 'Imóvel', campos: [
        { c: 'posse', r: 'Posse', t: 'lista', pad: 'alugada',
          op: [['propria', 'Própria'], ['alugada', 'Alugada'], ['terceiro', 'De terceiro']] },
        { c: 'aluguel_mensal', r: 'Aluguel mensal', t: 'dinheiro', so: 'master' },
        { c: 'proprietario', r: 'Proprietário', t: 'texto' },
        { c: 'proprietario_telefone', r: 'Telefone do proprietário', t: 'telefone' },
      ] },
      { t: 'Internet', campos: [
        { c: 'tem_wifi', r: 'Tem wi-fi', t: 'sim', pad: true },
        { c: 'qualidade_sinal', r: 'Qualidade do sinal', t: 'lista',
          op: [['boa', 'Boa'], ['fraca', 'Fraca'], ['sem sinal', 'Sem sinal']],
          dica: 'Sinal fraco é o motivo de o app guardar os registros e enviar depois' },
      ] },
      { t: 'Outros', campos: [
        { c: 'ativo', r: 'Ativa', t: 'sim', pad: true },
        { c: 'observacoes', r: 'Observações', t: 'area', largo: true },
      ] },
    ],
  },

  /* --------------------------------------------- apartamentos */
  apartamentos: {
    titulo: 'Apartamento', plural: 'Apartamentos', icone: 'porta',
    sub: 'Dentro do apartamento ficam os quartos, e dentro dos quartos os leitos.',
    escrita: ['master', 'administrativo'],
    pai: { campo: 'unidade_id', tabela: 'unidades' },
    busca: ['numero', 'descricao'],
    colunas: [
      { c: 'numero', r: 'Apartamento', principal: true, prefixo: 'Apto ' },
      { c: 'unidade_id', r: 'Unidade', rel: 'unidades' },
      { c: '_quartos', r: 'Quartos', calculado: true },
      { c: '_leitos', r: 'Leitos', calculado: true },
    ],
    grupos: [
      { t: 'Identificação', campos: [
        { c: 'unidade_id', r: 'Unidade', t: 'rel', rel: 'unidades', ob: true },
        { c: 'numero', r: 'Número', t: 'texto', ob: true, dica: 'Ex.: 101, A1, B3' },
        { c: 'andar', r: 'Andar', t: 'texto' },
        { c: 'descricao', r: 'Descrição', t: 'texto', largo: true },
        { c: 'area_m2', r: 'Área em m²', t: 'numero' },
      ] },
      { t: 'O que tem', campos: [
        { c: 'tem_cozinha', r: 'Tem cozinha', t: 'sim', pad: true },
        { c: 'tem_sala', r: 'Tem sala', t: 'sim', pad: false },
        { c: 'banheiros', r: 'Banheiros', t: 'inteiro', pad: 1 },
      ] },
      { t: 'Destinação', campos: [
        { c: 'centro_custo_padrao_id', r: 'Centro de custo padrão', t: 'rel', rel: 'centros_custo', campo: 'codigo',
          dica: 'Sugerido na entrada do hóspede. Pode ser trocado caso a caso' },
        { c: 'exclusivo_empresa_id', r: 'Exclusivo da empresa', t: 'rel', rel: 'empresas',
          dica: 'Deixe vazio se o apartamento é compartilhado entre empresas' },
      ] },
      { t: 'Airbnb', dica: 'Para o apartamento que também é alugado por temporada.', campos: [
        { c: 'airbnb_ativo', r: 'Sincroniza com o Airbnb', t: 'sim', pad: false },
        { c: 'airbnb_ical_url', r: 'Endereço do calendário (iCal)', t: 'texto', largo: true },
      ] },
      { t: 'Outros', campos: [
        { c: 'ativo', r: 'Ativo', t: 'sim', pad: true },
        { c: 'observacoes', r: 'Observações', t: 'area', largo: true },
      ] },
    ],
  },

  /* -------------------------------------------------- quartos */
  quartos: {
    titulo: 'Quarto', plural: 'Quartos', icone: 'cama',
    escrita: ['master', 'administrativo'],
    pai: { campo: 'apartamento_id', tabela: 'apartamentos' },
    colunas: [
      { c: 'numero', r: 'Quarto', principal: true, prefixo: 'Quarto ' },
      { c: 'nome', r: 'Nome' },
      { c: '_leitos', r: 'Leitos', calculado: true },
    ],
    grupos: [
      { t: 'O quarto', campos: [
        { c: 'apartamento_id', r: 'Apartamento', t: 'rel', rel: 'apartamentos', campo: 'numero', ob: true },
        { c: 'numero', r: 'Número', t: 'inteiro', ob: true },
        { c: 'nome', r: 'Nome', t: 'texto', dica: 'Ex.: Suíte, Quarto dos fundos' },
        { c: 'tem_ar', r: 'Tem ar-condicionado', t: 'sim', pad: false },
        { c: 'tem_banheiro', r: 'Tem banheiro', t: 'sim', pad: false },
        { c: 'tem_armario', r: 'Tem armário', t: 'sim', pad: true },
        { c: 'ativo', r: 'Ativo', t: 'sim', pad: true },
        { c: 'observacoes', r: 'Observações', t: 'area', largo: true },
      ] },
    ],
  },

  /* --------------------------------------------------- leitos */
  leitos: {
    titulo: 'Leito', plural: 'Leitos', icone: 'cama',
    escrita: ['master', 'administrativo'],
    pai: { campo: 'quarto_id', tabela: 'quartos' },
    colunas: [
      { c: 'numero', r: 'Leito', principal: true, prefixo: 'Leito ' },
      { c: 'tipo', r: 'Tipo' },
      { c: 'situacao', r: 'Situação' },
    ],
    grupos: [
      { t: 'O leito', campos: [
        { c: 'quarto_id', r: 'Quarto', t: 'rel', rel: 'quartos', campo: 'numero', ob: true },
        { c: 'numero', r: 'Número', t: 'inteiro', ob: true },
        { c: 'tipo', r: 'Tipo', t: 'lista', pad: 'solteiro',
          op: [['solteiro', 'Solteiro'], ['casal', 'Casal'], ['beliche_alto', 'Beliche de cima'], ['beliche_baixo', 'Beliche de baixo']] },
        { c: 'situacao', r: 'Situação', t: 'lista', pad: 'livre',
          op: [['livre', 'Livre'], ['ocupado', 'Ocupado'], ['limpeza', 'Em limpeza'], ['bloqueado', 'Bloqueado'], ['reservado', 'Reservado']] },
        { c: 'motivo_bloqueio', r: 'Motivo do bloqueio', t: 'texto', largo: true },
        { c: 'ativo', r: 'Ativo', t: 'sim', pad: true },
        { c: 'observacoes', r: 'Observações', t: 'area', largo: true },
      ] },
    ],
  },

  /* ------------------------------------------------- hospedes */
  hospedes: {
    titulo: 'Hóspede', plural: 'Hóspedes', icone: 'pessoa',
    sub: 'A pessoa que dorme no leito. O cadastro fica guardado para as próximas estadias.',
    escrita: ['master', 'administrativo', 'operador'],
    busca: ['nome', 'cpf', 'matricula'],
    colunas: [
      { c: 'nome', r: 'Hóspede', principal: true },
      { c: 'cpf', r: 'CPF', f: 'cpf' },
      { c: 'empresa_id', r: 'Empresa', rel: 'empresas' },
      { c: 'funcao', r: 'Função' },
    ],
    grupos: [
      { t: 'Quem é', campos: [
        { c: 'nome', r: 'Nome completo', t: 'texto', ob: true, largo: true },
        { c: 'cpf', r: 'CPF', t: 'cpf' },
        { c: 'rg', r: 'RG', t: 'texto' },
        { c: 'data_nascimento', r: 'Data de nascimento', t: 'data' },
        { c: 'telefone', r: 'Telefone', t: 'telefone' },
        { c: 'email', r: 'E-mail', t: 'email' },
      ] },
      { t: 'Trabalho', campos: [
        { c: 'empresa_id', r: 'Empresa', t: 'rel', rel: 'empresas' },
        { c: 'funcao', r: 'Função', t: 'texto', dica: 'Ex.: soldador, encarregado' },
        { c: 'matricula', r: 'Matrícula', t: 'texto' },
        { c: 'documento_url', r: 'Link do documento', t: 'texto', largo: true },
      ] },
      { t: 'Outros', campos: [
        { c: 'ativo', r: 'Ativo', t: 'sim', pad: true },
        { c: 'observacoes', r: 'Observações', t: 'area', largo: true },
      ] },
    ],
  },

  /* -------------------------------------------------- insumos */
  insumos: {
    titulo: 'Insumo', plural: 'Insumos', icone: 'caixa',
    sub: 'Produtos de limpeza, descartáveis, EPI e enxoval.',
    escrita: ['master', 'administrativo'],
    busca: ['nome', 'categoria', 'codigo_interno'],
    colunas: [
      { c: 'nome', r: 'Insumo', principal: true },
      { c: 'categoria', r: 'Categoria' },
      { c: 'unidade_medida', r: 'Medida' },
      { c: 'custo_unitario', r: 'Custo', f: 'dinheiro', so: 'master' },
    ],
    grupos: [
      { t: 'O produto', campos: [
        { c: 'nome', r: 'Nome', t: 'texto', ob: true },
        { c: 'categoria', r: 'Categoria', t: 'lista',
          op: [['limpeza', 'Limpeza'], ['descartavel', 'Descartável'], ['epi', 'EPI'], ['enxoval', 'Enxoval'], ['manutencao', 'Manutenção']] },
        { c: 'unidade_medida', r: 'Unidade de medida', t: 'lista', ob: true, pad: 'unidade',
          op: [['unidade', 'Unidade'], ['litro', 'Litro'], ['kg', 'Quilo'], ['rolo', 'Rolo'],
            ['pacote', 'Pacote'], ['par', 'Par'], ['caixa', 'Caixa'], ['fardo', 'Fardo']] },
        { c: 'codigo_interno', r: 'Código interno', t: 'texto' },
      ] },
      { t: 'Compra', campos: [
        { c: 'custo_unitario', r: 'Custo unitário', t: 'dinheiro', so: 'master' },
        { c: 'fornecedor', r: 'Fornecedor', t: 'texto' },
        { c: 'controla_estoque', r: 'Controla estoque', t: 'sim', pad: true },
      ] },
      { t: 'Outros', campos: [
        { c: 'ativo', r: 'Ativo', t: 'sim', pad: true },
        { c: 'observacoes', r: 'Observações', t: 'area', largo: true },
      ] },
    ],
  },

  /* --------------------------------------------------- perfis */
  perfis: {
    titulo: 'Pessoa da equipe', plural: 'Equipe e acessos', icone: 'pessoas',
    sub: 'Quem entra no portal e no app, e o que cada um pode fazer.',
    escrita: ['master'], criarCom: 'criaracesso',
    busca: ['nome', 'email', 'cpf'],
    colunas: [
      { c: 'nome', r: 'Pessoa', principal: true },
      { c: '_entra', r: 'Entra com', calculado: true },
      { c: 'papel', r: 'Papel' },
      { c: 'unidade_padrao_id', r: 'Unidade', rel: 'unidades' },
      { c: '_horario', r: 'Horário do app', calculado: true },
    ],
    grupos: [
      { t: 'Quem é', campos: [
        { c: 'nome', r: 'Nome completo', t: 'texto', ob: true, largo: true },
        { c: 'apelido', r: 'Como aparece nas telas', t: 'texto' },
        { c: 'cpf', r: 'CPF', t: 'cpf' },
        { c: 'telefone', r: 'Telefone', t: 'telefone' },
        { c: 'email', r: 'Entra com', t: 'texto', soLeitura: true, dica: 'E-mail ou usuário. Não se troca por aqui' },
      ] },
      { t: 'O que pode fazer', campos: [
        { c: 'papel', r: 'Papel', t: 'lista', ob: true, pad: 'camareira',
          op: PAPEIS.map(([v, r, d]) => [v, r + ' — ' + d]) },
        { c: 'unidade_padrao_id', r: 'Unidade onde trabalha', t: 'rel', rel: 'unidades' },
        { c: 'empresa_id', r: 'Empresa', t: 'rel', rel: 'empresas', dica: 'Só para o papel Contratante' },
        { c: 'pode_ver_valores', r: 'Vê valores e faturamento', t: 'sim', pad: false,
          dica: 'O master sempre vê. Para os outros, só marcando aqui' },
        { c: 'ativo', r: 'Acesso liberado', t: 'sim', pad: true,
          dica: 'Desmarque para tirar o acesso sem apagar o histórico da pessoa' },
      ] },
      { t: 'Trava de horário do app', dica: 'Deixe em branco para quem não tem trava. A recusa é feita pelo banco, então mudar o relógio do celular não adianta.', campos: [
        { c: 'hora_inicio', r: 'Começa às', t: 'hora' },
        { c: 'hora_fim', r: 'Termina às', t: 'hora' },
        { c: 'dias_semana', r: 'Dias da semana', t: 'dias', pad: [1, 2, 3, 4, 5, 6] },
      ] },
      { t: 'Outros', campos: [
        { c: 'observacoes', r: 'Observações', t: 'area', largo: true },
      ] },
    ],
  },

  /* ----------------------------------------- checklist_modelo */
  checklist_modelo: {
    titulo: 'Item do checklist', plural: 'Checklist da limpeza', icone: 'prancheta',
    sub: 'O roteiro que aparece no celular da equipe em toda limpeza nova.',
    escrita: ['master', 'administrativo'],
    colunas: [
      { c: 'ordem', r: '#', principal: true },
      { c: 'grupo', r: 'Grupo' },
      { c: 'descricao', r: 'Item' },
      { c: 'obrigatorio', r: 'Obrigatório', f: 'sim' },
    ],
    grupos: [
      { t: 'O item', campos: [
        { c: 'grupo', r: 'Grupo', t: 'lista', ob: true,
          op: [['Quartos', 'Quartos'], ['Banheiro', 'Banheiro'], ['Cozinha', 'Cozinha'],
            ['Área comum', 'Área comum'], ['Vistoria', 'Vistoria']] },
        { c: 'descricao', r: 'O que fazer', t: 'texto', ob: true, largo: true },
        { c: 'ordem', r: 'Ordem', t: 'inteiro', pad: 0 },
        { c: 'obrigatorio', r: 'Obrigatório', t: 'sim', pad: true },
        { c: 'ativo', r: 'Ativo', t: 'sim', pad: true },
      ] },
    ],
  },
};

/* Ordem em que os cadastros aparecem, que também é a ordem em
   que precisam ser preenchidos na primeira vez. */
const ORDEM_CADASTROS = ['empresas', 'centros_custo', 'contratos', 'unidades',
  'apartamentos', 'quartos', 'leitos', 'insumos', 'checklist_modelo', 'hospedes', 'perfis'];

function podeEscrever(tabela) {
  const m = MODELO[tabela];
  if (!m) return false;
  return (m.escrita || []).includes(Sessao.papel());
}
function podeLer(tabela) {
  const m = MODELO[tabela];
  if (!m) return false;
  if (m.leitura) return m.leitura.includes(Sessao.papel());
  return true;
}
function camposDe(tabela) {
  const m = MODELO[tabela];
  if (!m) return [];
  const saida = [];
  m.grupos.forEach((g) => g.campos.forEach((c) => {
    if (c.so && Sessao.papel() !== c.so) return;
    saida.push(c);
  }));
  return saida;
}
