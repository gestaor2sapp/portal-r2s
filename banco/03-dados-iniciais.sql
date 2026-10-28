-- ============================================================
--  PORTAL R2S HOSPEDAGEM — DADOS INICIAIS
--  Rodar depois de 01-estrutura.sql e 02-acessos.sql
-- ============================================================
--  Aqui vai só o que é igual para qualquer operação: o checklist
--  da limpeza e o catálogo de insumos. Unidades, empresas e tarifas
--  são dados reais do Leonardo e entram pela tela de Cadastros.
-- ============================================================

-- ------------------------------------------------------------
--  Checklist da limpeza
-- ------------------------------------------------------------
insert into checklist_modelo (grupo, descricao, obrigatorio, ordem) values
  ('Quartos',  'Trocar roupa de cama e fronhas',              true,  10),
  ('Quartos',  'Varrer e passar pano no chão',                true,  20),
  ('Quartos',  'Tirar o pó dos móveis e da janela',           true,  30),
  ('Quartos',  'Limpar o filtro do ar-condicionado',          true,  40),
  ('Quartos',  'Recolher o lixo',                             true,  50),
  ('Banheiro', 'Lavar vaso, pia e box',                       true,  60),
  ('Banheiro', 'Trocar as toalhas',                           true,  70),
  ('Banheiro', 'Repor papel higiênico e sabonete',            true,  80),
  ('Banheiro', 'Limpar o espelho',                            true,  90),
  ('Cozinha e área comum', 'Lavar e guardar a louça',          true, 100),
  ('Cozinha e área comum', 'Limpar a geladeira e tirar o que venceu', true, 110),
  ('Cozinha e área comum', 'Limpar fogão e bancada',           true, 120),
  ('Vistoria', 'Testar chuveiro, torneiras e descarga',        true, 130),
  ('Vistoria', 'Testar lâmpadas, tomadas e ar-condicionado',   true, 140),
  ('Vistoria', 'Conferir portas, janelas e fechaduras',        true, 150),
  ('Vistoria', 'Contar o enxoval: lençóis, toalhas e cobertores', true, 160)
on conflict do nothing;

-- ------------------------------------------------------------
--  Catálogo de insumos
--  O custo vem do que a R2S paga hoje; ajuste na tela de Cadastros.
-- ------------------------------------------------------------
insert into insumos (nome, categoria, unidade_medida, custo_unitario) values
  ('Desinfetante',        'limpeza',     'litro',    9.80),
  ('Água sanitária',      'limpeza',     'litro',    5.40),
  ('Sabão em pó',         'limpeza',     'kg',      14.90),
  ('Limpador multiuso',   'limpeza',     'litro',   11.50),
  ('Detergente',          'limpeza',     'litro',    4.20),
  ('Papel higiênico',     'descartável', 'rolo',     1.60),
  ('Saco de lixo 50 L',   'descartável', 'pacote',  12.00),
  ('Sabonete',            'descartável', 'unidade',  2.30),
  ('Esponja',             'limpeza',     'unidade',  1.90),
  ('Luva de borracha',    'EPI',         'par',      8.50),
  ('Máscara descartável', 'EPI',         'unidade',  0.70),
  ('Touca descartável',   'EPI',         'unidade',  0.45),
  ('Pano de chão',        'limpeza',     'unidade',  6.40),
  ('Lençol de solteiro',  'enxoval',     'unidade', 38.00),
  ('Toalha de banho',     'enxoval',     'unidade', 24.00),
  ('Cobertor',            'enxoval',     'unidade', 59.00)
on conflict do nothing;

-- ------------------------------------------------------------
--  Categorias de avaria usadas no app
-- ------------------------------------------------------------
--  Ficam no código do app (lista CATS). Se virarem tabela um dia,
--  é só criar categorias_avaria e apontar avarias.categoria para ela.

-- ------------------------------------------------------------
--  O PRIMEIRO ACESSO
-- ------------------------------------------------------------
--  Não crie usuário à mão aqui. A ordem é esta:
--
--  1. Abra o portal no navegador.
--  2. Clique em "Criar meu acesso" e cadastre o e-mail do Leonardo
--     com uma senha. O perfil nasce trancado, de propósito.
--  3. Volte aqui no editor de SQL e rode UMA vez:
--
--         select tornar_master('leonardo@r2shospedagem.com.br');
--
--  4. Recarregue o portal. Ele já entra como master.
--
--  Daí em diante, cada pessoa da equipe cria o próprio acesso na
--  mesma tela, e o master libera em Cadastros > Equipe e acessos,
--  onde também define o papel, a unidade e o horário do app.
--
--  A função tornar_master só funciona enquanto não houver master.
--  Depois disso ela se recusa, para ninguém se promover sozinho.
