import type { MongoConnectionState } from "./mongoState.js";

/** Page d’accueil racine API (port défini par PORT, défaut 4080). */
export function landingHtml(port: number, mongo: MongoConnectionState): string {
  const admin = "http://127.0.0.1:5380";
  const kiosk = "http://127.0.0.1:5381";

  let mongoBlock = "";
  if (mongo.status === "loading") {
    mongoBlock = `<p><strong>MongoDB :</strong> connexion en cours…</p>`;
  } else if (mongo.status === "ok") {
    mongoBlock = `<p><strong>MongoDB :</strong> connecté.</p>`;
  } else {
    mongoBlock = `<p><strong>MongoDB : ERREUR</strong> — ${escapeHtml(mongo.message)}</p>
<p>Démarrez la base, puis rechargez cette page :</p>
<pre>npm run mongo:up</pre>
<p>Ou installez MongoDB localement et vérifiez <code>MONGODB_URI</code> (ex. <code>mongodb://127.0.0.1:27019/cartel_museum</code>).</p>`;
  }

  return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="utf-8"/>
  <meta name="viewport" content="width=device-width, initial-scale=1"/>
  <title>Cartels FCMH — API</title>
</head>
<body>
  <h1>Musée FCMH — Cartels</h1>
  <p>Le serveur HTTP écoute sur le port <strong>${port}</strong>.</p>
  ${mongoBlock}
  <p><strong>Back-office</strong> : <a href="${admin}/login">${admin}/login</a></p>
  <p><strong>Kiosque</strong> : <a href="${kiosk}/?number=1">${kiosk}/?number=1</a></p>
  <p><a href="/docs">Documentation API (Swagger)</a> — <a href="/health">/health</a></p>
  <hr/>
  <p>Pour lancer API + interfaces :</p>
  <pre>npm run mongo:up
npm run dev</pre>
  <p>Utilisez <strong>http://127.0.0.1</strong> en <strong>http</strong> (pas https).</p>
</body>
</html>`;
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
