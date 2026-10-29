-- ============================================================
--  PORTAL R2S HOSPEDAGEM — HORÁRIO DE BRASÍLIA
--  Rodar depois de 01, 02, 03 e 04. Pode rodar de novo à vontade.
-- ------------------------------------------------------------
--  O banco guarda todo instante em UTC, que é o certo: não muda
--  com fuso nem com horário de verão. O problema é na hora de
--  transformar instante em DIA.
--
--  Uma entrada às 21:30 de 31 de outubro, em Macaé, é 01 de
--  novembro às 00:30 em UTC. Se a conta de diárias cortar o
--  instante em UTC, essa diária sai do boletim de outubro e
--  aparece no de novembro. O hóspede dormiu em outubro.
--
--  Então toda conta de dia passa a dizer, em letras, de que fuso
--  está falando.
-- ============================================================

-- ------------------------------------------------------------
--  O dia a que um instante pertence, em Brasília
-- ------------------------------------------------------------
create or replace function dia_br(p_quando timestamptz)
returns date
language sql
immutable
as $$
  select (p_quando at time zone 'America/Sao_Paulo')::date;
$$;

comment on function dia_br(timestamptz) is
  'Converte um instante para o dia que ele tem em Brasília. Use em toda conta de diária.';

-- ------------------------------------------------------------
--  Hoje, em Brasília
-- ------------------------------------------------------------
create or replace function hoje_br()
returns date
language sql
stable
as $$
  select (now() at time zone 'America/Sao_Paulo')::date;
$$;

-- ------------------------------------------------------------
--  A conta de diárias, agora pelo dia certo
-- ------------------------------------------------------------
create or replace function diarias_do_periodo(p_inicio date, p_fim date)
returns table (
  empresa_id uuid, empresa text, centro_custo_id uuid, centro_custo text,
  hospedes bigint, diarias bigint
) language sql stable as $$
  select em.id, em.nome, cc.id, cc.codigo,
         count(distinct e.hospede_id),
         sum(greatest(0,
             least(coalesce(dia_br(e.saida_em), e.saida_prevista, p_fim + 1) - 1, p_fim)
             - greatest(dia_br(e.entrada_em), p_inicio) + 1))
    from estadias e
    join empresas em on em.id = e.empresa_id
    left join centros_custo cc on cc.id = e.centro_custo_id
   where e.status in ('ativa', 'encerrada')
     and dia_br(e.entrada_em) <= p_fim
     and coalesce(dia_br(e.saida_em), e.saida_prevista, p_fim + 1) > p_inicio
   group by em.id, em.nome, cc.id, cc.codigo;
$$;

-- ------------------------------------------------------------
--  Conferência
-- ------------------------------------------------------------
--  Isto tem que devolver 2026-10-31, e não 2026-11-01:
--
--    select dia_br('2026-11-01T00:30:00Z'::timestamptz) as deve_ser_31_de_outubro;
--
--  E isto, a data de hoje em Macaé:
--
--    select hoje_br();
