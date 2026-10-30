/* ============================================================
   PORTAL R2S HOSPEDAGEM — SERVIÇO DE SEGUNDO PLANO
   Guarda o portal no aparelho para ele abrir com sinal ruim.
   Dado nunca é guardado aqui: só a casca do app.
   ------------------------------------------------------------
   A versão anterior servia o código guardado primeiro e só
   buscava o novo por trás, para a visita seguinte. Numa página
   comum isso é bom. Aqui era um defeito sério: uma correção
   subia para o ar e a pessoa continuava rodando a versão velha
   sem saber de nada — nem recarregar com Ctrl+Shift+R adiantava,
   porque quem responde é este arquivo, não o navegador.

   Num sistema que mede diária e fecha quinzena, rodar código
   velho é pior que abrir devagar. Então o código do portal
   (html, css, js) passa a vir da REDE primeiro, com o que está
   guardado servindo de reserva para quando não há sinal. As
   imagens continuam vindo do aparelho, que não mudam.
   ============================================================ */

const VERSAO = 'r2s-v6';

const CASCA = [
  './',
  'index.html',
  'manifest.webmanifest',
  'app/estilo.css',
  'app/config.js',
  'app/marca.js',
  'app/nucleo.js',
  'app/modelo.js',
  'app/ui.js',
  'app/dados.js',
  'app/entrada.js',
  'app/cadastros.js',
  'app/portal-operacao.js',
  'app/portal-gestao.js',
  'app/app-campo.js',
  'app/principal.js',
  'icones/icone-192.png',
  'icones/icone-512.png',
];

/* O que é código do portal — isto vem da rede primeiro. */
function ehCodigo(caminho) {
  return caminho.endsWith('/')
    || /\.(html|css|js|webmanifest|json)$/i.test(caminho);
}

self.addEventListener('install', (ev) => {
  ev.waitUntil(
    caches.open(VERSAO)
      .then((c) => Promise.allSettled(CASCA.map((a) => c.add(a))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (ev) => {
  ev.waitUntil(
    caches.keys()
      .then((nomes) => Promise.all(nomes.filter((n) => n !== VERSAO).map((n) => caches.delete(n))))
      .then(() => self.clients.claim())
  );
});

function guardar(pedido, resposta) {
  if (resposta && resposta.ok) {
    const copia = resposta.clone();
    caches.open(VERSAO).then((c) => c.put(pedido, copia)).catch(() => { /* nada */ });
  }
  return resposta;
}

self.addEventListener('fetch', (ev) => {
  const pedido = ev.request;
  if (pedido.method !== 'GET') return;

  const url = new URL(pedido.url);

  /* Banco, login e fotos: sempre pela rede. Dado velho em tela
     de ocupação é pior que tela vazia.                          */
  if (url.pathname.startsWith('/rest/v1/')
      || url.pathname.startsWith('/auth/v1/')
      || url.pathname.startsWith('/storage/v1/')) return;

  /* Outra origem (fontes): rede primeiro, cache como reserva. */
  if (url.origin !== location.origin) {
    ev.respondWith(
      fetch(pedido).then((r) => guardar(pedido, r)).catch(() => caches.match(pedido))
    );
    return;
  }

  /* O código do portal: REDE primeiro, aparelho como reserva.
     É isto que garante que uma correção chegue na pessoa. */
  if (ehCodigo(url.pathname)) {
    ev.respondWith(
      fetch(pedido)
        .then((r) => guardar(pedido, r))
        .catch(() => caches.match(pedido)
          .then((g) => g || caches.match('index.html')))
    );
    return;
  }

  /* Imagens e ícones: do aparelho, que é mais rápido e não muda. */
  ev.respondWith(
    caches.match(pedido).then((guardado) => guardado
      || fetch(pedido).then((r) => guardar(pedido, r)).catch(() => guardado))
  );
});
