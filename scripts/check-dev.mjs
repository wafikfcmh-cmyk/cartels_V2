#!/usr/bin/env node
/**
 * Vérifie que les serveurs de dev répondent (à lancer pendant `npm run dev`).
 * Usage : node scripts/check-dev.mjs
 */
const targets = [
  ["API", "http://127.0.0.1:4080/health"],
  ["API (localhost IPv6 test)", "http://localhost:4080/health"],
  ["Admin", "http://127.0.0.1:5380/login"],
  ["Kiosque", "http://127.0.0.1:5381/"],
];

async function one(name, url) {
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(3000) });
    return { name, url, ok: r.ok, status: r.status };
  } catch (e) {
    return { name, url, ok: false, error: e.cause?.message || e.message };
  }
}

console.log("Vérification des URLs de développement…\n");
let failed = false;
for (const [name, url] of targets) {
  const r = await one(name, url);
  if (r.ok) {
    console.log(`  OK  ${name} (${r.status ?? "?"})  ${url}`);
  } else {
    failed = true;
    console.log(`  ❌ ${name}  ${url}`);
    console.log(`      → ${r.error ?? "pas de réponse"}`);
  }
}

console.log(`
Si tout est ❌ : lancez depuis la racine du projet :
  npm run mongo:up    (Docker doit être démarré)
  npm run dev

Si seul « localhost » échoue mais 127.0.0.1 fonctionne : utilisez toujours des URLs en http://127.0.0.1:…
`);
process.exit(failed ? 1 : 0);
