// Modo sin cobertura. Guarda SOLO la página /sin-cobertura y sus archivos, nunca páginas con datos.
const CAJA = "certiobra-sin-cobertura-v1";
const PAGINA = "/sin-cobertura";

async function guardar() {
  const r = await fetch(PAGINA, { cache: "no-store" });
  if (!r.ok) return;
  const html = await r.clone().text();
  const archivos = [...new Set([...html.matchAll(/\/_next\/static\/[^"'\\\s)<>]+/g)].map((m) => m[0]))];
  const caja = await caches.open(CAJA);
  // Primero los archivos y luego la página, para que nunca quede una página a medias
  await Promise.all(archivos.map(async (a) => {
    if (await caja.match(a)) return;
    const x = await fetch(a);
    if (x.ok) await caja.put(a, x);
  }));
  // Las tipografías se piden desde el CSS
  await Promise.all(archivos.filter((a) => a.includes(".css")).map(async (a) => {
    const css = await (await caja.match(a))?.text();
    const base = new URL(a, self.location.origin);
    for (const m of css?.matchAll(/url\(["']?([^"')]+\.woff2)["']?\)/g) ?? []) {
      const u = new URL(m[1], base).pathname;
      if (!(await caja.match(u))) { const x = await fetch(u).catch(() => null); if (x?.ok) { await caja.put(u, x); archivos.push(u); } } else archivos.push(u);
    }
  }));
  await caja.put(PAGINA, r);
  // Fuera lo de versiones anteriores
  const vale = new Set([PAGINA, ...archivos.map((a) => new URL(a, self.location.origin).pathname)]);
  for (const k of await caja.keys()) if (!vale.has(new URL(k.url).pathname)) await caja.delete(k);
}

self.addEventListener("install", (e) => e.waitUntil(guardar().then(() => self.skipWaiting())));
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("message", (e) => { if (e.data === "actualiza") e.waitUntil(guardar().catch(() => {})); });

self.addEventListener("fetch", (e) => {
  const { request: r } = e;
  if (r.method !== "GET") return;
  const url = new URL(r.url);
  if (url.origin !== self.location.origin) return;
  if (r.mode === "navigate" && /^\/(dashboard|trabajo|sin-cobertura)(\/|$)/.test(url.pathname)) {
    e.respondWith(fetch(r).catch(async () => (await caches.match(PAGINA)) ?? Response.error()));
  } else if (url.pathname.startsWith("/_next/static/")) {
    e.respondWith(caches.match(r, { ignoreSearch: true }).then((x) => x ?? fetch(r)));
  }
});
