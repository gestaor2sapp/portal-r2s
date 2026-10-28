-- ============================================================
--  PORTAL R2S HOSPEDAGEM — ACESSO DA EQUIPE
--  Rodar depois de 01, 02 e 03. Pode rodar de novo sem problema.
-- ------------------------------------------------------------
--  A equipe de campo não tem e-mail, e não dá para depender de
--  e-mail para nada: o serviço que vem de graça com o Supabase
--  manda pouquíssimas mensagens por hora e quase sempre some no
--  spam. Então o master cria o acesso e define a senha dentro do
--  próprio portal, e a pessoa entra com um usuário curto.
-- ============================================================

-- ------------------------------------------------------------
--  Definir a senha de alguém da equipe
-- ------------------------------------------------------------
--  Só o master. O banco confere de novo, então mesmo que alguém
--  chame isso por fora do portal, não passa.
create or replace function definir_senha(p_perfil uuid, p_senha text)
returns text
language plpgsql
security definer
set search_path = public, extensions, auth
as $$
declare
  alvo perfis;
  eu   perfis;
begin
  select * into eu from perfis where id = auth.uid();
  if eu is null or eu.papel <> 'master' or not eu.ativo then
    return 'Só o master pode definir a senha de outra pessoa.';
  end if;

  if length(coalesce(p_senha, '')) < 6 then
    return 'A senha precisa ter pelo menos 6 caracteres.';
  end if;

  select * into alvo from perfis where id = p_perfil;
  if alvo is null then
    return 'Não achei essa pessoa.';
  end if;

  -- Um master não mexe na senha de outro master.
  if alvo.papel = 'master' and alvo.id <> auth.uid() then
    return 'Não dá para trocar a senha de outro master. Ele troca a própria.';
  end if;

  update auth.users
     set encrypted_password = crypt(p_senha, gen_salt('bf')),
         updated_at = now()
   where id = p_perfil;

  if not found then
    return 'Essa pessoa não tem acesso criado.';
  end if;

  insert into registro_atividades
    (usuario_id, usuario_nome, acao, entidade, entidade_id, origem)
  values
    (auth.uid(), coalesce(eu.nome, 'master'),
     'Definiu a senha de ' || alvo.nome, 'perfis', p_perfil, 'portal');

  return 'ok';
exception when undefined_function then
  return 'O banco está sem a extensão pgcrypto. Rode: create extension if not exists pgcrypto with schema extensions;';
end $$;

revoke execute on function definir_senha(uuid, text) from public, anon;
grant  execute on function definir_senha(uuid, text) to authenticated;

-- ------------------------------------------------------------
--  Conferir se um usuário já existe, antes de tentar criar
-- ------------------------------------------------------------
--  Devolve só sim ou não: ninguém consegue varrer a lista de
--  e-mails do sistema com isso.
create or replace function usuario_existe(p_email text)
returns boolean
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  if not e_gestao() then
    return true;      -- quem não é da gestão não descobre nada por aqui
  end if;
  return exists (select 1 from auth.users where lower(email) = lower(trim(p_email)));
end $$;

revoke execute on function usuario_existe(text) from public, anon;
grant  execute on function usuario_existe(text) to authenticated;

-- ------------------------------------------------------------
--  Garantia: a extensão de senha precisa existir
-- ------------------------------------------------------------
create extension if not exists pgcrypto with schema extensions;

-- ------------------------------------------------------------
--  Conferência
-- ------------------------------------------------------------
--  Depois de rodar, isto tem que devolver duas linhas:
--
--    select proname from pg_proc
--     where proname in ('definir_senha','usuario_existe');
