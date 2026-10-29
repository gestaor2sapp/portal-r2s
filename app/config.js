/* ============================================================
   PORTAL R2S HOSPEDAGEM — CONFIGURAÇÃO
   ------------------------------------------------------------
   Este é o ÚNICO arquivo que precisa ser editado na instalação.
   Os dois primeiros valores vêm do Supabase, em Settings > API.
   ============================================================ */

window.R2S = {

  /* Endereço do projeto no Supabase. */
  url: 'https://ptaggwkeuwelglkyrnjy.supabase.co',

  /* Chave pública de leitura (anon). Pode ficar aqui: ela só
     funciona dentro das regras de acesso do banco. A chave
     service_role NUNCA entra neste arquivo.
     A chave nova equivalente, se um dia a antiga for desligada,
     é a publishable: sb_publishable_MtBI4wnMAQbIe2xW60JyAA__RbmK45A */
  chave: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InB0YWdnd2tldXdlbGdsa3lybmp5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTMxMjc5MzksImV4cCI6MjEwODcwMzkzOX0.Eo6XqRObSN2I7hqfTagNt8RZcQh5XV6BOVV0wj5Ou8g',

  /* Nome que aparece no rodapé e nos boletins. */
  empresa: 'R2S Hospedagem, Soluções Logísticas',
  cnpj: '',

  /* Fuso em que o portal mostra e conta os dias. O banco guarda
     tudo em UTC; é aqui que se decide como isso vira dia e hora
     na tela — e em que diária uma entrada da noite cai.          */
  fuso: 'America/Sao_Paulo',

  /* A equipe de campo entra com um usuário simples, sem e-mail.
     Por dentro o portal completa com este domínio, que não precisa
     existir de verdade: é só para o banco ter um endereço único.  */
  dominioEquipe: 'equipe.r2shospedagem.com.br',

  /* Cômodos fotografados na limpeza, na ordem do checklist. */
  comodos: ['Quarto 1', 'Quarto 2', 'Banheiro', 'Cozinha'],

  /* Quantos meses as fotos ficam guardadas. */
  guardaDeFotosMeses: 12,

  /* Tamanho com que o portal abre no computador, em por cento.
     O Leonardo pode mudar na hora, pelo menu do perfil, e o
     navegador lembra a escolha dele.                            */
  escalaPadrao: 80,
};
