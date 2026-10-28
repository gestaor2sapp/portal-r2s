/* ============================================================
   PORTAL R2S HOSPEDAGEM — SERVIÇO DE SEGUNDO PLANO
   Guarda o portal no aparelho para ele abrir com sinal ruim.
   Dado nunca é guardado aqui: só a casca do app.
   ============================================================ */

const VERSAO = 'r2s-v2';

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
      fetch(pedido).then((r) => {
        if (r && r.ok) {
          const copia = r.clone();
          caches.open(VERSAO).then((c) => c.put(pedido, copia));
        }
        return r;
      }).catch(() => caches.match(pedido))
    );
    return;
  }

  /* A casca: cache primeiro, e atualiza por trás. */
  ev.respondWith(
    caches.match(pedido).then((guardado) => {
      const daRede = fetch(pedido).then((r) => {
        if (r && r.ok) {
          const copia = r.clone();
          caches.open(VERSAO).then((c) => c.put(pedido, copia));
        }
        return r;
      }).catch(() => guardado || caches.match('index.html'));
      return guardado || daRede;
    })
  );
});
