// Navigation only. Never cache private pages, actions or API responses.
self.addEventListener("fetch", (event) => {
  if (event.request.mode !== "navigate" || event.request.method !== "GET")
    return;
  event.respondWith(
    fetch(event.request).catch(
      () =>
        new Response(
          `<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Hors connexion | Dundaat</title><body style="background:#f3e9dc;color:#1f4d3a;font:18px/1.5 system-ui;padding:9vw"><strong>Dundaat</strong><h1>Vous êtes hors connexion</h1><p>Vérifiez vos données mobiles ou votre Wi-Fi, puis rechargez cette page.</p><button onclick="location.reload()" style="background:#1f4d3a;color:white;padding:14px 24px;border:0;border-radius:26px;font:inherit">Réessayer</button></body></html>`,
          {
            status: 503,
            headers: {
              "Content-Type": "text/html;charset=utf-8",
              "Cache-Control": "no-store",
            },
          },
        ),
    ),
  );
});
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
