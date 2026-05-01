# Musée FCMH — Gestion et diffusion des cartels

Application web monorepo : **API** (Node.js / Express / MongoDB), **back-office** (React / Vite / Tailwind), **kiosque** (React PWA).

## Prérequis

- Node.js 20+
- MongoDB en local ou via Docker

## Configuration

Copier les variables d’environnement :

```bash
cp .env.example .env
```

Adapter `JWT_SECRET`, `MONGODB_URI`, `ADMIN_BOOTSTRAP_*`, et **`PORT`** si besoin (défaut API : **4080**).  
Après `npm install`, le paquet `@cartel/shared` est compilé automatiquement (`prepare`).

### Démarrage (ordre recommandé)

1. **Docker Desktop** : doit tourner si vous utilisez `npm run mongo:up` (sinon la commande échoue — démarrez l’app Docker puis relancez).
2. **Base de données** : `npm run mongo:up` (conteneur MongoDB exposé sur le port 27019).
3. **Applications** : `npm run dev` à la racine (API + admin + kiosque).

### URLs vérifiées (HTTP 200, développement local)

| Rôle | URL |
|------|-----|
| Page d’accueil API + liens | **http://127.0.0.1:4080/** |
| Santé (API joignable ; `ready: true` seulement si MongoDB est OK) | **http://127.0.0.1:4080/health** |
| Back-office (connexion) | **http://127.0.0.1:5380/login** |
| Kiosque | **http://127.0.0.1:5381/** |

Utilisez **`http://127.0.0.1`** (pas `https://`). Tant que MongoDB n’est pas joignable, l’API répond quand même sur le port 4080, mais le login / les données restent indisponibles jusqu’à une connexion réussie à la base.

### « Ce site est inaccessible » avec `localhost` mais pas avec `127.0.0.1`

Le navigateur peut résoudre **`localhost`** en IPv6 (`::1`) alors qu’un serveur ne parlait qu’IPv4 — les serveurs sont configurés pour mieux accepter les deux ; en cas de doute utilisez toujours **`http://127.0.0.1:4080/`** (API) ou **`http://127.0.0.1:5380/login`** (admin).

Pendant que `npm run dev` tourne, vous pouvez vérifier les ports : `npm run check:dev`.

## Développement

**1. MongoDB** (obligatoire pour l’API). Avec Docker :

```bash
npm run mongo:up
```

**2. Tout lancer en une commande** (API + admin + kiosque) :

```bash
npm install
npm run dev
```

Sinon, séparément :

```bash
npm run dev -w @cartel/api
```

Dans d’autres terminaux :

```bash
npm run dev -w @cartel/admin    # http://localhost:5380
npm run dev -w @cartel/kiosk    # http://localhost:5381
```

Le proxy Vite redirige `/api` et `/uploads` vers l’API (`http://localhost:4080`). Les ports par défaut sont **5380** (admin) et **5381** (kiosque). Si un port est déjà pris, Vite propose un autre port dans le terminal : utilisez **exactement** l’URL affichée (en **http**, pas https). En développement, l’API accepte tout `http://localhost:*` et `http://127.0.0.1:*` pour le CORS.

### « Ce site est inaccessible »

1. **Testez d’abord l’API** : [http://127.0.0.1:4080/](http://127.0.0.1:4080/) — si cette page s’affiche, le serveur tourne ; suivez les liens vers l’admin et le kiosque. **Code d’erreur -102 (ou “connection refused”)** = aucun programme n’écoute sur le port configuré pour l’API (par défaut **4080**) : lancez l’API avec `npm run dev -w @cartel/api` (ou `npm run dev` pour tout) depuis le dossier du projet. Tant que le terminal n’affiche pas `API listening on…`, le navigateur ne pourra pas se connecter.
2. Vérifiez dans le terminal que l’API affiche `API listening on…` — sinon lisez les messages **MongoDB** et lancez `npm run mongo:up`.
3. **Admin / kiosque** : **http://127.0.0.1:5380/login** et **http://127.0.0.1:5381/** seulement après que Vite ait affiché une ligne `Local: http://127.0.0.1:…` (un autre port si 5380/5381 sont occupés).
4. Ne pas utiliser `https://` en local.
5. Sur un autre appareil que votre PC, `127.0.0.1` ne pointe pas vers votre machine : utilisez l’IP LAN (ex. `http://192.168.x.x:5380`).

Compte bootstrap par défaut (voir `.env.example`) : `admin@museum.local` / `ChangeMe123!`.

## Import des fiches Word (`data/`)

```bash
# avec MongoDB joignable (MONGODB_URI dans .env à la racine ou exportée)
npm run seed:docx
```

## Quiz d’exemple (5 questions par cartel, à partir des espèces du cartel)

Remplace un quiz existant portant le titre **« Quiz — espèces (exemple auto) »** pour chaque cartel actif.

```bash
npm run seed:quiz
```

## Docker

```bash
docker compose up --build
```

L’API écoute sur le port **4080** (mappé depuis le conteneur). Les interfaces web se lancent en local avec `npm run dev` ou après `npm run build` en les servant via votre reverse proxy (fichiers dans `apps/admin/dist` et `apps/kiosk/dist`).

## Documentation API

- Schéma OpenAPI : `GET http://localhost:4080/openapi.json`
- Swagger UI : `http://localhost:4080/docs`

## Kiosque visiteur

URL type : `http://localhost:5381/?number=1` (le **numéro** doit correspondre à un cartel **actif** en base). Alternative : `GET /api/kiosk/cartel?mac=...` pour résolution par adresse MAC.
# cartels_V2
