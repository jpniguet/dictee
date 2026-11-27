/*
 * Service worker facultatif : ajoute les en-têtes COOP/COEP à la page
 * pour activer l'isolation inter-origines (crossOriginIsolated).
 * Effet : Whisper peut utiliser plusieurs cœurs du processeur (2 à 4 fois plus rapide sans carte graphique).
 * Utile sur un hébergement statique qui ne permet pas de régler les en-têtes (GitHub Pages par exemple).
 * Si votre serveur envoie déjà ces en-têtes, ce fichier ne sert à rien mais ne gêne pas.
 */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.cache === 'only-if-cached' && req.mode !== 'same-origin') return;
  if (new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(
    fetch(req).then((res) => {
      if (!res || res.status === 0 || res.type === 'opaque') return res;
      const h = new Headers(res.headers);
      h.set('Cross-Origin-Embedder-Policy', 'credentialless');
      h.set('Cross-Origin-Opener-Policy', 'same-origin');
      return new Response(res.body, { status: res.status, statusText: res.statusText, headers: h });
    })
  );
});
