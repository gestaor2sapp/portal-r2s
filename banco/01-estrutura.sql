-- ============================================================
--  PORTAL R2S HOSPEDAGEM — ESTRUTURA DO BANCO
--  Banco: PostgreSQL (Supabase)
--  Rodar na ordem: 01-estrutura.sql, 02-acessos.sql, 03-dados-iniciais.sql
-- ============================================================
--  Convenções usadas em todo o arquivo:
--    · toda tabela tem id, criado_em e atualizado_em
--    · dinheiro é numeric(12,2), nunca float
--    · quem fez cada coisa fica gravado em campos *_por
--    · nada é apagado: usa-se o campo ativo
-- ============================================================

create extension if not exists "pgcrypto";

-- ------------------------------------------------------------
--  Tipos
-- ------------------------------------------------------------
do $$ begin
  create type papel_usuario as enum
    ('master', 'administrativo', 'operador', 'camareira', 'manutencao', 'contratante');
exception when duplicate_object then null; end $$;

do $$ begin
  create type situacao_leito as enum ('livre', 'ocupado', 'limpeza', 'bloqueado', 'reservado');
exception when duplicate_object then null; end $$;

do $$ begin
  create type status_estadia as enum ('prevista', 'ativa', 'encerrada', 'cancelada');
exception when duplicate_object then null; end $$;

do $$ begin
  create type modo_cobranca as enum ('leito', 'quarto', 'apartamento');
exception when duplicate_object then null; end $$;

do $$ begin
  create type status_medicao as enum ('aberta', 'fechada', 'enviada', 'aprovada', 'contestada', 'faturada');
exception when duplicate_object then null; end $$;

do $$ begin
  create type status_limpeza as enum ('pendente', 'andamento', 'concluida', 'cancelada');
exception when duplicate_object then null; end $$;

do $$ begin
  create type tipo_limpeza as enum ('saida', 'semanal', 'extra', 'vistoria');
exception when duplicate_object then null; end $$;

do $$ begin
  create type gravidade_avaria as enum ('baixa', 'media', 'alta');
exception when duplicate_object then null; end $$;

do $$ begin
  create type status_avaria as enum ('aberta', 'orcamento', 'em_reparo', 'resolvida', 'cancelada');
exception when duplicate_object then null; end $$;

do $$ begin
  create type status_pedido as enum ('pendente', 'aprovado', 'comprado', 'entregue', 'recusado');
exception when duplicate_object then null; end $$;

do $$ begin
  create type momento_foto as enum ('selfie_epi', 'antes', 'depois', 'avaria', 'documento');
exception when duplicate_object then null; end $$;

-- ------------------------------------------------------------
--  Atualização automática de atualizado_em
-- ------------------------------------------------------------
create or replace function marcar_atualizacao()
returns trigger language plpgsql as $$
begin
  new.atualizado_em := now();
  return new;
end $$;

-- ============================================================
--  1. PESSOAS E ACESSOS
-- ============================================================

-- Liga-se ao usuário do Supabase (auth.users). O login é por e-mail
-- e senha; a camareira pode entrar por CPF, resolvido na tela.
create table if not exists perfis (
  id                uuid primary key references auth.users(id) on delete cascade,
  nome              text not null,
  apelido           text,                       -- como aparece nas telas
  cpf               text unique,
  telefone          text,
  email             text,
  papel             papel_usuario not null default 'camareira',
  unidade_padrao_id uuid,                       -- unidade onde trabalha
  empresa_id        uuid,                       -- só para papel 'contratante'
  pode_ver_valores  boolean not null default false,
  hora_inicio       time,                       -- trava de horário do app
  hora_fim          time,
  dias_semana       int[] default '{1,2,3,4,5,6}',   -- 0=domingo … 6=sábado
  foto_url          text,
  ativo             boolean not null default true,
  ultimo_acesso_em  timestamptz,
  observacoes       text,
  criado_em         timestamptz not null default now(),
  atualizado_em     timestamptz not null default now()
);
create index if not exists ix_perfis_papel on perfis(papel) where ativo;

-- ============================================================
--  2. CONTRATANTES
-- ============================================================

create table if not exists empresas (
  id                 uuid primary key default gen_random_uuid(),
  nome               text not null,             -- nome usado nas telas
  razao_social       text,
  cnpj               text unique,
  inscricao_estadual text,
  inscricao_municipal text,
  cor                text default '#5E646B',    -- cor no quadro de ocupação
  contato_nome       text,
  contato_cargo      text,
  contato_email      text,
  contato_telefone   text,
  financeiro_email   text,                      -- para onde vai o boletim
  endereco_cep       text,
  endereco_logradouro text,
  endereco_numero    text,
  endereco_complemento text,
  endereco_bairro    text,
  endereco_cidade    text,
  endereco_uf        char(2),
  particular         boolean not null default false,  -- hóspede que paga direto
  ativo              boolean not null default true,
  observacoes        text,
  criado_em          timestamptz not null default now(),
  atualizado_em      timestamptz not null default now()
);

create table if not exists centros_custo (
  id             uuid primary key default gen_random_uuid(),
  empresa_id     uuid not null references empresas(id) on delete restrict,
  codigo         text not null,                 -- 1042, EF-220, FN-3100
  nome           text not null,                 -- Terminal Imbetiba
  obra           text,
  responsavel    text,
  responsavel_email text,
  responsavel_telefone text,
  ativo          boolean not null default true,
  observacoes    text,
  criado_em      timestamptz not null default now(),
  atualizado_em  timestamptz not null default now(),
  unique (empresa_id, codigo)
);

create table if not exists contratos (
  id                uuid primary key default gen_random_uuid(),
  empresa_id        uuid not null references empresas(id) on delete restrict,
  numero            text,
  inicio            date not null,
  fim               date,
  modo_cobranca     modo_cobranca not null default 'leito',
  tarifa_diaria     numeric(12,2) not null,
  tarifa_fim_semana numeric(12,2),
  conta_dia_entrada boolean not null default true,
  conta_dia_saida   boolean not null default false,
  cobra_no_show     boolean not null default false,
  cobra_cama_reservada boolean not null default false,  -- folga do funcionário
  minimo_garantido  int,                         -- leitos pagos mesmo sem uso
  reajuste_indice   text,                        -- IPCA, IGP-M
  reajuste_mes      int,
  dia_corte_1       int not null default 15,
  dia_corte_2       int,                         -- nulo = último dia do mês
  prazo_boletim_dias int not null default 3,
  aprovador_nome    text,
  aprovador_email   text,
  ativo             boolean not null default true,
  arquivo_url       text,                        -- PDF do contrato assinado
  observacoes       text,
  criado_em         timestamptz not null default now(),
  atualizado_em     timestamptz not null default now()
);
create index if not exists ix_contratos_empresa on contratos(empresa_id) where ativo;

-- ============================================================
--  3. UNIDADES, APARTAMENTOS, QUARTOS E LEITOS
-- ============================================================

create table if not exists unidades (
  id              uuid primary key default gen_random_uuid(),
  nome            text not null,                -- Residencial Imbetiba
  cidade          text not null,
  uf              char(2) not null,
  endereco_cep    text,
  endereco_logradouro text,
  endereco_numero text,
  endereco_complemento text,
  endereco_bairro text,
  ponto_referencia text,
  latitude        numeric(10,7),                -- confere a chegada da camareira
  longitude       numeric(10,7),
  raio_metros     int not null default 250,     -- tolerância da conferência
  posse           text default 'alugada',       -- propria, alugada, terceiro
  aluguel_mensal  numeric(12,2),
  proprietario    text,
  proprietario_telefone text,
  responsavel_id  uuid references perfis(id),
  telefone        text,
  tem_wifi        boolean default true,
  qualidade_sinal text,                         -- boa, fraca, sem sinal
  ativo           boolean not null default true,
  observacoes     text,
  criado_em       timestamptz not null default now(),
  atualizado_em   timestamptz not null default now()
);

alter table perfis
  drop constraint if exists perfis_unidade_padrao_fk,
  add constraint perfis_unidade_padrao_fk
  foreign key (unidade_padrao_id) references unidades(id);

alter table perfis
  drop constraint if exists perfis_empresa_fk,
  add constraint perfis_empresa_fk
  foreign key (empresa_id) references empresas(id);

create table if not exists apartamentos (
  id                   uuid primary key default gen_random_uuid(),
  unidade_id           uuid not null references unidades(id) on delete restrict,
  numero               text not null,           -- 101, A1, B3
  andar                text,
  descricao            text,
  area_m2              numeric(8,2),
  tem_cozinha          boolean not null default true,
  tem_sala             boolean not null default false,
  banheiros            int not null default 1,
  centro_custo_padrao_id uuid references centros_custo(id),
  exclusivo_empresa_id uuid references empresas(id),   -- apto fechado p/ uma empresa
  airbnb_ativo         boolean not null default false,
  airbnb_ical_url      text,
  airbnb_sincronizado_em timestamptz,
  ativo                boolean not null default true,
  observacoes          text,
  criado_em            timestamptz not null default now(),
  atualizado_em        timestamptz not null default now(),
  unique (unidade_id, numero)
);

create table if not exists quartos (
  id              uuid primary key default gen_random_uuid(),
  apartamento_id  uuid not null references apartamentos(id) on delete cascade,
  numero          int not null,                 -- 1, 2, 3
  nome            text,                         -- Suíte, Quarto dos fundos
  tem_ar          boolean not null default false,
  tem_banheiro    boolean not null default false,
  tem_armario     boolean not null default true,
  ativo           boolean not null default true,
  observacoes     text,
  criado_em       timestamptz not null default now(),
  atualizado_em   timestamptz not null default now(),
  unique (apartamento_id, numero)
);

create table if not exists leitos (
  id              uuid primary key default gen_random_uuid(),
  quarto_id       uuid not null references quartos(id) on delete cascade,
  numero          int not null,
  tipo            text not null default 'solteiro',  -- solteiro, casal, beliche_alto, beliche_baixo
  situacao        situacao_leito not null default 'livre',
  situacao_desde  timestamptz not null default now(),
  motivo_bloqueio text,
  ativo           boolean not null default true,
  observacoes     text,
  criado_em       timestamptz not null default now(),
  atualizado_em   timestamptz not null default now(),
  unique (quarto_id, numero)
);
create index if not exists ix_leitos_situacao on leitos(situacao) where ativo;

-- ============================================================
--  4. HÓSPEDES E ESTADIAS
-- ============================================================

create table if not exists hospedes (
  id             uuid primary key default gen_random_uuid(),
  nome           text not null,
  cpf            text,
  rg             text,
  data_nascimento date,
  telefone       text,
  email          text,
  empresa_id     uuid references empresas(id),
  funcao         text,                          -- soldador, encarregado
  matricula      text,
  documento_url  text,                          -- foto do crachá ou documento
  observacoes    text,
  ativo          boolean not null default true,
  criado_em      timestamptz not null default now(),
  atualizado_em  timestamptz not null default now()
);
create index if not exists ix_hospedes_cpf on hospedes(cpf);
create index if not exists ix_hospedes_nome on hospedes using gin (to_tsvector('portuguese', nome));

create table if not exists estadias (
  id                uuid primary key default gen_random_uuid(),
  leito_id          uuid not null references leitos(id) on delete restrict,
  hospede_id        uuid not null references hospedes(id) on delete restrict,
  empresa_id        uuid not null references empresas(id) on delete restrict,
  centro_custo_id   uuid references centros_custo(id),
  contrato_id       uuid references contratos(id),
  status            status_estadia not null default 'ativa',
  entrada_prevista  date,
  entrada_em        timestamptz,
  saida_prevista    date,
  saida_em          timestamptz,
  diarias           int,                         -- calculado no fechamento
  tarifa_aplicada   numeric(12,2),
  registrado_por    uuid references perfis(id),
  encerrado_por     uuid references perfis(id),
  entrada_conferida boolean not null default false,
  observacoes       text,
  criado_em         timestamptz not null default now(),
  atualizado_em     timestamptz not null default now()
);
create index if not exists ix_estadias_leito on estadias(leito_id, entrada_em);
create index if not exists ix_estadias_periodo on estadias(empresa_id, entrada_em, saida_em);
create index if not exists ix_estadias_abertas on estadias(status) where status = 'ativa';

-- Conferência diária: prova que o hóspede estava mesmo lá
create table if not exists conferencias (
  id             uuid primary key default gen_random_uuid(),
  estadia_id     uuid not null references estadias(id) on delete cascade,
  data           date not null,
  presente       boolean not null default true,
  conferido_por  uuid references perfis(id),
  conferido_em   timestamptz not null default now(),
  observacao     text,
  unique (estadia_id, data)
);

-- ============================================================
--  5. MEDIÇÃO E BOLETIM
-- ============================================================

create table if not exists medicoes (
  id               uuid primary key default gen_random_uuid(),
  empresa_id       uuid not null references empresas(id) on delete restrict,
  centro_custo_id  uuid references centros_custo(id),
  contrato_id      uuid references contratos(id),
  periodo_inicio   date not null,
  periodo_fim      date not null,
  numero_boletim   text unique,
  status           status_medicao not null default 'aberta',
  diarias          int not null default 0,
  hospedes         int not null default 0,
  quartos          int not null default 0,
  tarifa           numeric(12,2),
  valor_diarias    numeric(12,2) not null default 0,
  valor_avarias    numeric(12,2) not null default 0,
  valor_total      numeric(12,2) not null default 0,
  emitido_por      uuid references perfis(id),
  emitido_em       timestamptz,
  enviado_em       timestamptz,
  token_aprovacao  text unique,                  -- link que o contratante abre
  aprovado_nome    text,
  aprovado_em      timestamptz,
  contestado_em    timestamptz,
  contestacao      text,
  nota_fiscal      text,
  faturado_em      timestamptz,
  pdf_url          text,
  observacoes      text,
  criado_em        timestamptz not null default now(),
  atualizado_em    timestamptz not null default now(),
  unique (empresa_id, centro_custo_id, periodo_inicio, periodo_fim)
);

create table if not exists medicao_itens (
  id            uuid primary key default gen_random_uuid(),
  medicao_id    uuid not null references medicoes(id) on delete cascade,
  estadia_id    uuid references estadias(id),
  avaria_id     uuid,
  hospede_nome  text not null,
  hospede_cpf   text,
  apartamento   text,
  quarto        text,
  entrada       date,
  saida         date,
  diarias       int not null default 0,
  tarifa        numeric(12,2),
  valor         numeric(12,2) not null default 0,
  tipo          text not null default 'diaria',  -- diaria, avaria, desconto
  descricao     text,
  ordem         int
);
create index if not exists ix_medicao_itens on medicao_itens(medicao_id, ordem);

-- ============================================================
--  6. LIMPEZA E VISTORIA
-- ============================================================

create table if not exists limpezas (
  id                uuid primary key default gen_random_uuid(),
  apartamento_id    uuid not null references apartamentos(id) on delete restrict,
  responsavel_id    uuid references perfis(id),
  tipo              tipo_limpeza not null default 'saida',
  status            status_limpeza not null default 'pendente',
  prioridade        boolean not null default false,
  programada_para   timestamptz,
  iniciada_em       timestamptz,
  finalizada_em     timestamptz,
  duracao_minutos   int,
  local_conferido   boolean not null default false,
  latitude          numeric(10,7),
  longitude         numeric(10,7),
  selfie_epi_url    text,
  selfie_epi_em     timestamptz,
  checklist_total   int not null default 0,
  checklist_feitos  int not null default 0,
  fotos_antes       int not null default 0,
  fotos_depois      int not null default 0,
  avarias_abertas   int not null default 0,
  proxima_entrada_em timestamptz,                -- a que hora o quarto precisa estar pronto
  observacoes       text,
  criado_em         timestamptz not null default now(),
  atualizado_em     timestamptz not null default now()
);
create index if not exists ix_limpezas_dia on limpezas(status, programada_para);

-- Modelo do checklist: a R2S define, vale para toda limpeza nova
create table if not exists checklist_modelo (
  id         uuid primary key default gen_random_uuid(),
  grupo      text not null,                      -- Quartos, Banheiro, Cozinha, Vistoria
  descricao  text not null,
  obrigatorio boolean not null default true,
  ordem      int not null default 0,
  ativo      boolean not null default true
);

create table if not exists limpeza_itens (
  id          uuid primary key default gen_random_uuid(),
  limpeza_id  uuid not null references limpezas(id) on delete cascade,
  grupo       text not null,
  descricao   text not null,
  feito       boolean not null default false,
  feito_em    timestamptz,
  ordem       int not null default 0
);
create index if not exists ix_limpeza_itens on limpeza_itens(limpeza_id, ordem);

create table if not exists fotos (
  id             uuid primary key default gen_random_uuid(),
  limpeza_id     uuid references limpezas(id) on delete cascade,
  avaria_id      uuid,
  estadia_id     uuid references estadias(id) on delete cascade,
  momento        momento_foto not null,
  comodo         text,                           -- Quarto 1, Banheiro, Cozinha
  url            text not null,
  largura        int,
  altura         int,
  bytes          int,
  tirada_em      timestamptz not null default now(),
  latitude       numeric(10,7),
  longitude      numeric(10,7),
  enviada_por    uuid references perfis(id),
  apagar_depois_de date,                         -- política de guarda
  criado_em      timestamptz not null default now()
);
create index if not exists ix_fotos_limpeza on fotos(limpeza_id, momento);

-- ============================================================
--  7. AVARIAS
-- ============================================================

create table if not exists avarias (
  id                uuid primary key default gen_random_uuid(),
  apartamento_id    uuid not null references apartamentos(id) on delete restrict,
  quarto_id         uuid references quartos(id),
  leito_id          uuid references leitos(id),
  limpeza_id        uuid references limpezas(id),
  categoria         text not null,                -- Vidro ou janela, Hidráulica, Elétrica…
  titulo            text not null,
  descricao         text,
  gravidade         gravidade_avaria not null default 'media',
  urgente           boolean not null default false,
  status            status_avaria not null default 'aberta',
  registrado_por    uuid references perfis(id),
  registrada_em     timestamptz not null default now(),
  manutencao_avisada_em timestamptz,
  manutencao_responsavel text,
  foto_url          text,
  hospede_responsavel_id uuid references hospedes(id),
  empresa_cobranca_id uuid references empresas(id),
  cobravel          boolean not null default false,
  valor_orcamento   numeric(12,2),
  valor_cobrado     numeric(12,2),
  fornecedor        text,
  previsao_reparo   date,
  resolvida_em      timestamptz,
  resolvido_por     uuid references perfis(id),
  medicao_id        uuid references medicoes(id),  -- em qual boletim foi cobrada
  observacoes       text,
  criado_em         timestamptz not null default now(),
  atualizado_em     timestamptz not null default now()
);
create index if not exists ix_avarias_abertas on avarias(status) where status <> 'resolvida';
create index if not exists ix_avarias_urgentes on avarias(urgente) where urgente and status <> 'resolvida';

alter table fotos
  drop constraint if exists fotos_avaria_fk,
  add constraint fotos_avaria_fk foreign key (avaria_id) references avarias(id) on delete cascade;

alter table medicao_itens
  drop constraint if exists medicao_itens_avaria_fk,
  add constraint medicao_itens_avaria_fk foreign key (avaria_id) references avarias(id);

create table if not exists avaria_eventos (
  id         uuid primary key default gen_random_uuid(),
  avaria_id  uuid not null references avarias(id) on delete cascade,
  tipo       text not null,                       -- registrada, avisada, orcamento, reparo, resolvida
  descricao  text,
  valor      numeric(12,2),
  por        uuid references perfis(id),
  em         timestamptz not null default now()
);

-- ============================================================
--  8. INSUMOS
-- ============================================================

create table if not exists insumos (
  id             uuid primary key default gen_random_uuid(),
  nome           text not null,
  categoria      text,                            -- limpeza, descartável, EPI, enxoval
  unidade_medida text not null,                   -- litro, kg, rolo, pacote, par, unidade
  custo_unitario numeric(12,2),
  fornecedor     text,
  codigo_interno text,
  controla_estoque boolean not null default true,
  ativo          boolean not null default true,
  observacoes    text,
  criado_em      timestamptz not null default now(),
  atualizado_em  timestamptz not null default now()
);

create table if not exists estoque (
  id             uuid primary key default gen_random_uuid(),
  unidade_id     uuid not null references unidades(id) on delete cascade,
  insumo_id      uuid not null references insumos(id) on delete cascade,
  saldo          numeric(12,2) not null default 0,
  minimo         numeric(12,2) not null default 0,
  maximo         numeric(12,2),
  contado_em     timestamptz,
  contado_por    uuid references perfis(id),
  atualizado_em  timestamptz not null default now(),
  unique (unidade_id, insumo_id)
);

create table if not exists pedidos_insumo (
  id             uuid primary key default gen_random_uuid(),
  unidade_id     uuid not null references unidades(id) on delete restrict,
  solicitante_id uuid references perfis(id),
  status         status_pedido not null default 'pendente',
  criado_em      timestamptz not null default now(),
  aprovado_por   uuid references perfis(id),
  aprovado_em    timestamptz,
  recusado_motivo text,
  comprado_em    timestamptz,
  entregue_em    timestamptz,
  recebido_por   uuid references perfis(id),
  valor_total    numeric(12,2),
  nota_fiscal    text,
  observacao     text,
  atualizado_em  timestamptz not null default now()
);
create index if not exists ix_pedidos_pendentes on pedidos_insumo(status) where status = 'pendente';

create table if not exists pedido_itens (
  id                  uuid primary key default gen_random_uuid(),
  pedido_id           uuid not null references pedidos_insumo(id) on delete cascade,
  insumo_id           uuid not null references insumos(id) on delete restrict,
  quantidade          numeric(12,2) not null,
  quantidade_entregue numeric(12,2),
  custo_unitario      numeric(12,2),
  unique (pedido_id, insumo_id)
);

create table if not exists estoque_movimentos (
  id            uuid primary key default gen_random_uuid(),
  unidade_id    uuid not null references unidades(id) on delete restrict,
  insumo_id     uuid not null references insumos(id) on delete restrict,
  tipo          text not null,                    -- entrada, saida, ajuste, perda
  quantidade    numeric(12,2) not null,
  saldo_depois  numeric(12,2),
  pedido_id     uuid references pedidos_insumo(id),
  limpeza_id    uuid references limpezas(id),
  por           uuid references perfis(id),
  em            timestamptz not null default now(),
  observacao    text
);
create index if not exists ix_movimentos on estoque_movimentos(unidade_id, insumo_id, em desc);

-- ============================================================
--  9. AIRBNB (fase 2)
-- ============================================================

create table if not exists reservas_airbnb (
  id               uuid primary key default gen_random_uuid(),
  apartamento_id   uuid not null references apartamentos(id) on delete cascade,
  uid_ical         text not null,
  inicio           date not null,
  fim              date not null,
  titulo           text,
  hospedes         int,
  sincronizado_em  timestamptz not null default now(),
  unique (apartamento_id, uid_ical)
);
create index if not exists ix_airbnb_periodo on reservas_airbnb(apartamento_id, inicio, fim);

-- ============================================================
--  10. REGISTRO DE ATIVIDADES E AVISOS
-- ============================================================

create table if not exists registro_atividades (
  id             bigserial primary key,
  usuario_id     uuid references perfis(id),
  usuario_nome   text,                            -- guardado para o histórico não sumir
  acao           text not null,
  entidade       text,                            -- estadia, limpeza, avaria, pedido
  entidade_id    uuid,
  unidade_id     uuid references unidades(id),
  origem         text not null default 'app',     -- app, portal, sistema
  local_conferido boolean,
  latitude       numeric(10,7),
  longitude      numeric(10,7),
  detalhes       jsonb,
  em             timestamptz not null default now()
);
create index if not exists ix_registro_em on registro_atividades(em desc);
create index if not exists ix_registro_usuario on registro_atividades(usuario_id, em desc);

-- Tentativas de uso fora do horário ficam aqui também, com origem 'bloqueio'.

create table if not exists notificacoes (
  id           uuid primary key default gen_random_uuid(),
  canal        text not null,                     -- whatsapp, email
  destino      text not null,
  assunto      text,
  mensagem     text not null,
  referencia   text,                              -- avaria:uuid, medicao:uuid
  status       text not null default 'pendente',  -- pendente, enviada, falhou
  tentativas   int not null default 0,
  erro         text,
  criada_em    timestamptz not null default now(),
  enviada_em   timestamptz
);
create index if not exists ix_notificacoes_pendentes on notificacoes(status) where status = 'pendente';

-- ============================================================
--  11. GATILHOS
-- ============================================================

do $$
declare t text;
begin
  foreach t in array array['perfis','empresas','centros_custo','contratos','unidades','apartamentos',
                           'quartos','leitos','hospedes','estadias','medicoes','limpezas','avarias',
                           'insumos','pedidos_insumo'] loop
    execute format('drop trigger if exists tg_%s_atualizacao on %I', t, t);
    execute format('create trigger tg_%s_atualizacao before update on %I
                    for each row execute function marcar_atualizacao()', t, t);
  end loop;
end $$;

-- O saldo do estoque anda sozinho conforme os movimentos
create or replace function aplicar_movimento_estoque()
returns trigger language plpgsql as $$
declare novo numeric(12,2);
begin
  insert into estoque (unidade_id, insumo_id, saldo)
  values (new.unidade_id, new.insumo_id, 0)
  on conflict (unidade_id, insumo_id) do nothing;

  update estoque
     set saldo = saldo + case when new.tipo = 'entrada' then new.quantidade
                              when new.tipo = 'ajuste'  then new.quantidade
                              else -new.quantidade end,
         atualizado_em = now()
   where unidade_id = new.unidade_id and insumo_id = new.insumo_id
   returning saldo into novo;

  new.saldo_depois := novo;
  return new;
end $$;

drop trigger if exists tg_movimento_estoque on estoque_movimentos;
create trigger tg_movimento_estoque before insert on estoque_movimentos
for each row execute function aplicar_movimento_estoque();

-- A situação do leito acompanha a estadia
create or replace function sincronizar_leito()
returns trigger language plpgsql as $$
begin
  if new.status = 'ativa' and (old is null or old.status is distinct from 'ativa') then
    update leitos set situacao = 'ocupado', situacao_desde = now() where id = new.leito_id;
  elsif new.status = 'encerrada' and old.status = 'ativa' then
    update leitos set situacao = 'limpeza', situacao_desde = now() where id = new.leito_id;
  end if;
  return new;
end $$;

drop trigger if exists tg_estadia_leito on estadias;
create trigger tg_estadia_leito after insert or update on estadias
for each row execute function sincronizar_leito();

-- ============================================================
--  12. VISÕES
-- ============================================================

-- Quadro de ocupação pronto, sem precisar juntar tabela na tela
create or replace view vw_ocupacao as
select
  l.id              as leito_id,
  l.numero          as leito_numero,
  l.situacao,
  l.situacao_desde,
  q.id              as quarto_id,
  q.numero          as quarto_numero,
  a.id              as apartamento_id,
  a.numero          as apartamento,
  u.id              as unidade_id,
  u.nome            as unidade,
  u.cidade,
  u.uf,
  e.id              as estadia_id,
  h.nome            as hospede,
  em.nome           as empresa,
  em.cor            as empresa_cor,
  cc.codigo         as centro_custo,
  e.entrada_em,
  e.saida_prevista
from leitos l
join quartos q       on q.id = l.quarto_id
join apartamentos a  on a.id = q.apartamento_id
join unidades u      on u.id = a.unidade_id
left join estadias e on e.leito_id = l.id and e.status = 'ativa'
left join hospedes h on h.id = e.hospede_id
left join empresas em on em.id = e.empresa_id
left join centros_custo cc on cc.id = e.centro_custo_id
where l.ativo and a.ativo and u.ativo;

-- Diárias de um período, por centro de custo. A base do boletim.
create or replace function diarias_do_periodo(p_inicio date, p_fim date)
returns table (
  empresa_id uuid, empresa text, centro_custo_id uuid, centro_custo text,
  hospedes bigint, diarias bigint
) language sql stable as $$
  select em.id, em.nome, cc.id, cc.codigo,
         count(distinct e.hospede_id),
         sum(greatest(0,
             least(coalesce(e.saida_em::date, e.saida_prevista, p_fim + 1) - 1, p_fim)
             - greatest(e.entrada_em::date, p_inicio) + 1))
    from estadias e
    join empresas em on em.id = e.empresa_id
    left join centros_custo cc on cc.id = e.centro_custo_id
   where e.status in ('ativa', 'encerrada')
     and e.entrada_em::date <= p_fim
     and coalesce(e.saida_em::date, e.saida_prevista, p_fim + 1) > p_inicio
   group by em.id, em.nome, cc.id, cc.codigo;
$$;
