-- ============================================================
--  PORTAL R2S HOSPEDAGEM — ACESSOS E REGRAS DE SEGURANÇA
--  Rodar depois de 01-estrutura.sql
-- ============================================================
--  Aqui moram duas regras que o Leonardo pediu e que NÃO podem
--  viver só na tela:
--
--  1. Valores (tarifa, faturamento, custo) só para o master.
--     Esconder botão não é segurança: quem souber abrir o endereço
--     direto veria tudo. Por isso as tabelas com dinheiro só abrem
--     para o master, e todo mundo enxerga visões sem as colunas de
--     valor (as que começam com vw_).
--
--  2. A camareira só usa o app das 07:00 às 17:00.
--     A trava de verdade está na política de horário abaixo: mesmo
--     que alguém mude o relógio do celular, o banco recusa.
-- ============================================================

-- ------------------------------------------------------------
--  Quem é quem
-- ------------------------------------------------------------
create or replace function meu_perfil()
returns perfis language sql stable security definer set search_path = public as $$
  select * from perfis where id = auth.uid();
$$;

create or replace function meu_papel()
returns papel_usuario language sql stable security definer set search_path = public as $$
  select papel from perfis where id = auth.uid();
$$;

create or replace function e_master()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select papel = 'master' from perfis where id = auth.uid()), false);
$$;

create or replace function ve_valores()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select papel = 'master' or pode_ver_valores from perfis where id = auth.uid()), false);
$$;

create or replace function e_da_equipe()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select papel in ('master','administrativo','operador','camareira','manutencao')
                     and ativo from perfis where id = auth.uid()), false);
$$;

create or replace function e_gestao()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select papel in ('master','administrativo') and ativo
                     from perfis where id = auth.uid()), false);
$$;

create or replace function minha_unidade()
returns uuid language sql stable security definer set search_path = public as $$
  select unidade_padrao_id from perfis where id = auth.uid();
$$;

create or replace function minha_empresa()
returns uuid language sql stable security definer set search_path = public as $$
  select empresa_id from perfis where id = auth.uid();
$$;

-- Vê a unidade? Gestão vê todas; campo e limpeza veem a sua.
create or replace function vejo_unidade(p_unidade uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select e_gestao() or p_unidade is not distinct from minha_unidade();
$$;

-- ------------------------------------------------------------
--  A trava de horário
-- ------------------------------------------------------------
--  Vale só para quem tem hora_inicio e hora_fim preenchidos no
--  perfil (as camareiras). Operador e gestão não têm trava, porque
--  hóspede chega de madrugada.
create or replace function no_expediente()
returns boolean language plpgsql stable security definer set search_path = public as $$
declare p perfis; agora time; dia int;
begin
  select * into p from perfis where id = auth.uid();
  if p is null then return false; end if;
  if p.hora_inicio is null or p.hora_fim is null then return true; end if;

  agora := (now() at time zone 'America/Sao_Paulo')::time;
  dia   := extract(dow from (now() at time zone 'America/Sao_Paulo'))::int;

  if p.dias_semana is not null and not (dia = any(p.dias_semana)) then
    return false;
  end if;
  return agora >= p.hora_inicio and agora < p.hora_fim;
end $$;

-- Toda tentativa fora do horário fica registrada
create or replace function registrar_bloqueio(p_acao text, p_unidade uuid default null)
returns void language plpgsql security definer set search_path = public as $$
declare p perfis;
begin
  select * into p from perfis where id = auth.uid();
  insert into registro_atividades (usuario_id, usuario_nome, acao, origem, unidade_id, detalhes)
  values (auth.uid(), coalesce(p.nome, 'desconhecido'),
          'Tentou ' || p_acao || ' fora do horário', 'bloqueio',
          coalesce(p_unidade, p.unidade_padrao_id),
          jsonb_build_object('hora', (now() at time zone 'America/Sao_Paulo')::time,
                             'janela', coalesce(p.hora_inicio::text,'-') || ' às ' || coalesce(p.hora_fim::text,'-')));
end $$;

-- ============================================================
--  LIGAR A SEGURANÇA EM TODAS AS TABELAS
-- ============================================================
do $$
declare t text;
begin
  foreach t in array array['perfis','empresas','centros_custo','contratos','unidades','apartamentos',
                           'quartos','leitos','hospedes','estadias','conferencias','medicoes',
                           'medicao_itens','limpezas','checklist_modelo','limpeza_itens','fotos',
                           'avarias','avaria_eventos','insumos','estoque','pedidos_insumo',
                           'pedido_itens','estoque_movimentos','reservas_airbnb',
                           'registro_atividades','notificacoes'] loop
    execute format('alter table %I enable row level security', t);
  end loop;
end $$;

-- ------------------------------------------------------------
--  Perfis
-- ------------------------------------------------------------
drop policy if exists perfis_leitura on perfis;
create policy perfis_leitura on perfis for select
  using (id = auth.uid() or e_gestao());

drop policy if exists perfis_escrita on perfis;
create policy perfis_escrita on perfis for all
  using (e_master()) with check (e_master());

-- ------------------------------------------------------------
--  Cadastros que todo mundo da equipe precisa ler
-- ------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['empresas','centros_custo','unidades','apartamentos','quartos',
                           'leitos','insumos','checklist_modelo'] loop
    execute format('drop policy if exists %s_leitura on %I', t, t);
    execute format('create policy %s_leitura on %I for select using (e_da_equipe())', t, t);
    execute format('drop policy if exists %s_escrita on %I', t, t);
    execute format('create policy %s_escrita on %I for all using (e_gestao()) with check (e_gestao())', t, t);
  end loop;
end $$;

-- ------------------------------------------------------------
--  Contratos: tem tarifa dentro, então só master
-- ------------------------------------------------------------
drop policy if exists contratos_master on contratos;
create policy contratos_master on contratos for all
  using (ve_valores()) with check (e_master());

-- A equipe enxerga o contrato sem o dinheiro
create or replace view vw_contratos as
select id, empresa_id, numero, inicio, fim, modo_cobranca,
       conta_dia_entrada, conta_dia_saida, cobra_no_show, cobra_cama_reservada,
       dia_corte_1, dia_corte_2, prazo_boletim_dias,
       aprovador_nome, aprovador_email, ativo, observacoes
  from contratos;
grant select on vw_contratos to authenticated;

-- ------------------------------------------------------------
--  Hóspedes e estadias
-- ------------------------------------------------------------
drop policy if exists hospedes_leitura on hospedes;
create policy hospedes_leitura on hospedes for select using (e_da_equipe());
drop policy if exists hospedes_escrita on hospedes;
create policy hospedes_escrita on hospedes for all
  using (meu_papel() in ('master','administrativo','operador'))
  with check (meu_papel() in ('master','administrativo','operador'));

drop policy if exists estadias_leitura on estadias;
create policy estadias_leitura on estadias for select
  using (
    e_da_equipe()
    or (meu_papel() = 'contratante' and empresa_id = minha_empresa())
  );

drop policy if exists estadias_escrita on estadias;
create policy estadias_escrita on estadias for all
  using (meu_papel() in ('master','administrativo','operador'))
  with check (meu_papel() in ('master','administrativo','operador'));

drop policy if exists conferencias_tudo on conferencias;
create policy conferencias_tudo on conferencias for all
  using (e_da_equipe()) with check (e_da_equipe());

-- ------------------------------------------------------------
--  Medição: dinheiro. Só master na tabela.
-- ------------------------------------------------------------
drop policy if exists medicoes_master on medicoes;
create policy medicoes_master on medicoes for all
  using (ve_valores()
         or (meu_papel() = 'contratante' and empresa_id = minha_empresa()))
  with check (e_master());

drop policy if exists medicao_itens_master on medicao_itens;
create policy medicao_itens_master on medicao_itens for all
  using (ve_valores()
         or exists (select 1 from medicoes m
                     where m.id = medicao_id
                       and meu_papel() = 'contratante'
                       and m.empresa_id = minha_empresa()))
  with check (e_master());

-- A equipe acompanha as diárias, sem ver valor
create or replace view vw_medicoes as
select id, empresa_id, centro_custo_id, periodo_inicio, periodo_fim,
       numero_boletim, status, diarias, hospedes, quartos,
       emitido_em, enviado_em, aprovado_em, aprovado_nome, observacoes
  from medicoes;
grant select on vw_medicoes to authenticated;

-- ------------------------------------------------------------
--  Limpeza: a camareira só mexe na sua unidade e dentro do horário
-- ------------------------------------------------------------
drop policy if exists limpezas_leitura on limpezas;
create policy limpezas_leitura on limpezas for select
  using (
    e_gestao()
    or exists (select 1 from apartamentos a
                where a.id = apartamento_id and vejo_unidade(a.unidade_id))
  );

drop policy if exists limpezas_gestao on limpezas;
create policy limpezas_gestao on limpezas for all
  using (e_gestao()) with check (e_gestao());

-- A camareira inicia e atualiza a própria limpeza, só no expediente
drop policy if exists limpezas_camareira on limpezas;
create policy limpezas_camareira on limpezas for update
  using (
    meu_papel() = 'camareira'
    and responsavel_id = auth.uid()
    and no_expediente()
    and exists (select 1 from apartamentos a
                 where a.id = apartamento_id and a.unidade_id = minha_unidade())
  )
  with check (no_expediente());

drop policy if exists limpeza_itens_tudo on limpeza_itens;
create policy limpeza_itens_tudo on limpeza_itens for all
  using (exists (select 1 from limpezas l where l.id = limpeza_id))
  with check (no_expediente() or e_gestao());

drop policy if exists fotos_leitura on fotos;
create policy fotos_leitura on fotos for select using (e_da_equipe());
drop policy if exists fotos_envio on fotos;
create policy fotos_envio on fotos for insert
  with check (e_da_equipe() and (no_expediente() or e_gestao()));

-- ------------------------------------------------------------
--  Avarias: todos registram, só gestão fecha. Valores só master.
-- ------------------------------------------------------------
drop policy if exists avarias_leitura on avarias;
create policy avarias_leitura on avarias for select using (e_da_equipe());

drop policy if exists avarias_registro on avarias;
create policy avarias_registro on avarias for insert
  with check (e_da_equipe() and (no_expediente() or e_gestao()));

drop policy if exists avarias_gestao on avarias;
create policy avarias_gestao on avarias for update
  using (e_gestao() or meu_papel() = 'manutencao')
  with check (e_gestao() or meu_papel() = 'manutencao');

-- Sem as colunas de dinheiro
create or replace view vw_avarias as
select id, apartamento_id, quarto_id, leito_id, limpeza_id, categoria, titulo,
       descricao, gravidade, urgente, status, registrado_por, registrada_em,
       manutencao_avisada_em, manutencao_responsavel, foto_url, cobravel,
       fornecedor, previsao_reparo, resolvida_em, observacoes
  from avarias;
grant select on vw_avarias to authenticated;

drop policy if exists avaria_eventos_tudo on avaria_eventos;
create policy avaria_eventos_tudo on avaria_eventos for all
  using (e_da_equipe()) with check (e_da_equipe());

-- ------------------------------------------------------------
--  Insumos: quantidade todo mundo vê, custo só master
-- ------------------------------------------------------------
create or replace view vw_insumos as
select id, nome, categoria, unidade_medida, controla_estoque, ativo, observacoes
  from insumos;
grant select on vw_insumos to authenticated;

drop policy if exists estoque_leitura on estoque;
create policy estoque_leitura on estoque for select
  using (e_gestao() or vejo_unidade(unidade_id));
drop policy if exists estoque_escrita on estoque;
create policy estoque_escrita on estoque for all
  using (e_gestao()) with check (e_gestao());

drop policy if exists pedidos_leitura on pedidos_insumo;
create policy pedidos_leitura on pedidos_insumo for select
  using (e_gestao() or vejo_unidade(unidade_id));

drop policy if exists pedidos_criar on pedidos_insumo;
create policy pedidos_criar on pedidos_insumo for insert
  with check (e_da_equipe() and vejo_unidade(unidade_id) and (no_expediente() or e_gestao()));

drop policy if exists pedidos_gestao on pedidos_insumo;
create policy pedidos_gestao on pedidos_insumo for update
  using (e_gestao()) with check (e_gestao());

drop policy if exists pedido_itens_tudo on pedido_itens;
create policy pedido_itens_tudo on pedido_itens for all
  using (e_da_equipe()) with check (e_da_equipe());

drop policy if exists movimentos_leitura on estoque_movimentos;
create policy movimentos_leitura on estoque_movimentos for select
  using (e_gestao() or vejo_unidade(unidade_id));
drop policy if exists movimentos_escrita on estoque_movimentos;
create policy movimentos_escrita on estoque_movimentos for insert
  with check (e_gestao());

-- ------------------------------------------------------------
--  Airbnb, registro e avisos
-- ------------------------------------------------------------
drop policy if exists airbnb_leitura on reservas_airbnb;
create policy airbnb_leitura on reservas_airbnb for select using (e_da_equipe());
drop policy if exists airbnb_escrita on reservas_airbnb;
create policy airbnb_escrita on reservas_airbnb for all
  using (e_gestao()) with check (e_gestao());

-- O registro é só de leitura para gestão: ninguém apaga, ninguém edita
drop policy if exists registro_leitura on registro_atividades;
create policy registro_leitura on registro_atividades for select using (e_gestao());
drop policy if exists registro_escrita on registro_atividades;
create policy registro_escrita on registro_atividades for insert with check (e_da_equipe());

revoke update, delete on registro_atividades from authenticated;

drop policy if exists notificacoes_gestao on notificacoes;
create policy notificacoes_gestao on notificacoes for all
  using (e_gestao()) with check (e_da_equipe());

-- ============================================================
--  ARMAZENAMENTO DAS FOTOS
-- ============================================================
--  Três baldes. Documentos é o mais restrito: tem foto de documento
--  de hóspede, que é dado pessoal.
insert into storage.buckets (id, name, public)
values ('fotos-limpeza', 'fotos-limpeza', false),
       ('fotos-avarias', 'fotos-avarias', false),
       ('documentos',    'documentos',    false)
on conflict (id) do nothing;

drop policy if exists fotos_envio_equipe on storage.objects;
create policy fotos_envio_equipe on storage.objects for insert to authenticated
  with check (bucket_id in ('fotos-limpeza','fotos-avarias') and e_da_equipe());

drop policy if exists fotos_leitura_equipe on storage.objects;
create policy fotos_leitura_equipe on storage.objects for select to authenticated
  using (bucket_id in ('fotos-limpeza','fotos-avarias') and e_da_equipe());

drop policy if exists documentos_gestao on storage.objects;
create policy documentos_gestao on storage.objects for all to authenticated
  using (bucket_id = 'documentos' and e_gestao())
  with check (bucket_id = 'documentos' and e_gestao());

-- ============================================================
--  CONFERÊNCIA DO QUE FOI CRIADO
-- ============================================================
--  Rode para ver se ficou tudo em pé:
--    select tablename, rowsecurity from pg_tables
--     where schemaname = 'public' order by tablename;

-- ============================================================
--  ENTRADA NO SISTEMA
-- ------------------------------------------------------------
--  Quando alguém cria o acesso na tela de entrada, o Supabase
--  guarda só o e-mail e a senha. O perfil tem que nascer junto,
--  e tem que nascer TRANCADO: sem papel definido e sem acesso,
--  esperando o master liberar.
-- ============================================================

create or replace function criar_perfil_novo_usuario()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.perfis (id, nome, email, papel, ativo)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data->>'nome'), ''), split_part(new.email, '@', 1)),
    new.email,
    'camareira',
    false            -- trancado até o master liberar
  )
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists ao_criar_usuario on auth.users;
create trigger ao_criar_usuario
  after insert on auth.users
  for each row execute function criar_perfil_novo_usuario();

-- A pessoa pode criar o próprio perfil se o gatilho não pegou,
-- mas sempre trancado: ninguém se promove sozinho.
drop policy if exists perfis_criar_proprio on perfis;
create policy perfis_criar_proprio on perfis for insert to authenticated
  with check (id = auth.uid() and ativo = false and papel = 'camareira');

-- Marcar o último acesso sem dar permissão de escrita no perfil.
create or replace function marcar_acesso()
returns void language sql security definer set search_path = public as $$
  update perfis set ultimo_acesso_em = now() where id = auth.uid();
$$;

-- ------------------------------------------------------------
--  O PRIMEIRO MASTER
-- ------------------------------------------------------------
--  Rode UMA vez, aqui no editor de SQL, depois de criar o seu
--  acesso na tela de entrada do portal:
--
--      select tornar_master('leonardo@r2shospedagem.com.br');
--
--  Só funciona enquanto não existe nenhum master. Depois disso,
--  papéis se mudam pelo portal, em Cadastros > Equipe e acessos.
-- ------------------------------------------------------------
create or replace function tornar_master(p_email text)
returns text language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  if exists (select 1 from perfis where papel = 'master' and ativo) then
    return 'Já existe um master. Mude os papéis pelo portal, em Cadastros.';
  end if;
  select id into v_id from auth.users where lower(email) = lower(trim(p_email));
  if v_id is null then
    return 'Não achei esse e-mail. Crie o acesso na tela de entrada do portal primeiro.';
  end if;
  insert into perfis (id, nome, email, papel, ativo, pode_ver_valores)
  values (v_id, split_part(p_email, '@', 1), p_email, 'master', true, true)
  on conflict (id) do update
    set papel = 'master', ativo = true, pode_ver_valores = true,
        hora_inicio = null, hora_fim = null;
  return 'Pronto. ' || p_email || ' agora é master e já pode entrar no portal.';
end $$;

revoke execute on function tornar_master(text) from public, anon, authenticated;

-- ------------------------------------------------------------
--  Fotos: os baldes continuam fechados
-- ------------------------------------------------------------
--  As fotos da limpeza incluem selfie da equipe. Nada fica
--  aberto na internet: o portal pede um endereço assinado, que
--  vale por uma hora, toda vez que precisa mostrar.
drop policy if exists fotos_troca_equipe on storage.objects;
create policy fotos_troca_equipe on storage.objects for update to authenticated
  using (bucket_id in ('fotos-limpeza','fotos-avarias') and e_da_equipe())
  with check (bucket_id in ('fotos-limpeza','fotos-avarias') and e_da_equipe());

drop policy if exists fotos_apaga_gestao on storage.objects;
create policy fotos_apaga_gestao on storage.objects for delete to authenticated
  using (bucket_id in ('fotos-limpeza','fotos-avarias') and e_gestao());
