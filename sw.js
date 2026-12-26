const shell = "surgora-" + self.registration.scope + "BUILD_ID",
  local = "pdf-" + self.registration.scope;
self.oninstall = (e) =>
  e.waitUntil(caches.open(shell).then((c) => c.addAll(SHELL_FILES)));
self.onactivate = (e) =>
  e.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter(
              (k) =>
                k.startsWith("surgora-" + self.registration.scope) &&
                k !== shell,
            )
            .map((k) => caches.delete(k)),
        ),
      )
      .then(() => clients.claim()),
  );
self.onmessage = (e) => {
  if (e.data === "update") self.skipWaiting();
};
self.onfetch = (e) => {
  const r = e.request;
  if (
    r.method !== "GET" ||
    r.headers.has("Authorization") ||
    !r.url.startsWith(self.registration.scope) ||
    (r.url.includes("?") && r.mode !== "navigate")
  )
    return;
  e.respondWith(
    (async () => {
      const pdf = r.url.endsWith(".pdf"),
        c = await caches.open(pdf ? local : shell);
      const old = await c.match(r, { ignoreSearch: r.mode === "navigate" });
      if (old && !r.url.endsWith(".json")) return old;
      try {
        const res = await fetch(r, { cache: "no-cache" });
        if (res.ok && !pdf) await c.put(r, res.clone());
        return res;
      } catch (err) {
        if (old) return old;
        throw err;
      }
    })(),
  );
};
