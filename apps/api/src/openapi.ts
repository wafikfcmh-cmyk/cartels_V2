export const openApiDocument = {
  openapi: "3.0.3",
  info: {
    title: "Musée FCMH — API Cartels",
    version: "1.0.0",
    description:
      "API REST pour le back-office et le mode kiosque (espèces, cartels, médias, sauvegarde). Auth JWT via cookie httpOnly `token` ou header `Authorization: Bearer <token>`.",
  },
  servers: [{ url: "http://localhost:4080", description: "Développement" }],
  tags: [
    { name: "auth", description: "Authentification" },
    { name: "species", description: "Espèces (admin)" },
    { name: "cartels", description: "Cartels / bornes (admin)" },
    { name: "kiosk", description: "Consultation publique kiosque" },
    { name: "media", description: "Upload fichiers" },
    { name: "stats", description: "Statistiques dashboard" },
    { name: "backup", description: "Export / import JSON (admin)" },
  ],
  paths: {
    "/api/auth/login": {
      post: {
        tags: ["auth"],
        summary: "Connexion",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["email", "password"],
                properties: { email: { type: "string", format: "email" }, password: { type: "string" } },
              },
            },
          },
        },
        responses: {
          "200": { description: "Cookie JWT défini + profil utilisateur" },
          "401": { description: "Identifiants invalides" },
        },
      },
    },
    "/api/auth/logout": { post: { tags: ["auth"], summary: "Déconnexion", responses: { "200": { description: "OK" } } } },
    "/api/auth/me": { get: { tags: ["auth"], summary: "Profil courant", security: [{ bearerAuth: [] }], responses: { "200": { description: "OK" } } } },
    "/api/species": {
      get: {
        tags: ["species"],
        summary: "Liste paginée",
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: "page", in: "query", schema: { type: "integer" } },
          { name: "limit", in: "query", schema: { type: "integer" } },
          { name: "q", in: "query", schema: { type: "string" } },
          { name: "active", in: "query", schema: { type: "string", enum: ["true", "false"] } },
        ],
        responses: { "200": { description: "items, total, page, limit" } },
      },
      post: { tags: ["species"], summary: "Créer une espèce", security: [{ bearerAuth: [] }], responses: { "201": { description: "Créée" } } },
    },
    "/api/species/{id}": {
      get: { tags: ["species"], summary: "Détail", security: [{ bearerAuth: [] }], parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }], responses: { "200": { description: "OK" } } },
      patch: { tags: ["species"], summary: "Mise à jour", security: [{ bearerAuth: [] }], parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }], responses: { "200": { description: "OK" } } },
      delete: { tags: ["species"], summary: "Suppression", security: [{ bearerAuth: [] }], parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }], responses: { "200": { description: "OK" } } },
    },
    "/api/cartels": {
      get: { tags: ["cartels"], summary: "Liste paginée", security: [{ bearerAuth: [] }], responses: { "200": { description: "OK" } } },
      post: { tags: ["cartels"], summary: "Créer un cartel", security: [{ bearerAuth: [] }], responses: { "201": { description: "OK" } } },
    },
    "/api/cartels/{id}": {
      get: { tags: ["cartels"], summary: "Détail", security: [{ bearerAuth: [] }], parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }], responses: { "200": { description: "OK" } } },
      patch: { tags: ["cartels"], summary: "Mise à jour (+ historique)", security: [{ bearerAuth: [] }], parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }], responses: { "200": { description: "OK" } } },
      delete: { tags: ["cartels"], summary: "Suppression", security: [{ bearerAuth: [] }], parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }], responses: { "200": { description: "OK" } } },
    },
    "/api/cartels/{id}/species": {
      patch: {
        tags: ["cartels"],
        summary: "Ordre / liste des espèces sur le cartel",
        security: [{ bearerAuth: [] }],
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
        requestBody: {
          content: { "application/json": { schema: { type: "object", properties: { speciesIds: { type: "array", items: { type: "string" } } } } } },
        },
        responses: { "200": { description: "OK" } },
      },
    },
    "/api/cartels/{id}/ping": {
      get: { tags: ["cartels"], summary: "Test connectivité TCP port 80", security: [{ bearerAuth: [] }], parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }], responses: { "200": { description: "ok, ms" } } },
    },
    "/api/kiosk/cartel": {
      get: {
        tags: ["kiosk"],
        summary: "Résoudre un cartel actif + espèces",
        parameters: [
          { name: "number", in: "query", schema: { type: "string" } },
          { name: "mac", in: "query", schema: { type: "string" } },
        ],
        responses: { "200": { description: "cartel + species[]" }, "404": { description: "Introuvable" } },
      },
    },
    "/api/kiosk/species/{id}": {
      get: { tags: ["kiosk"], summary: "Détail espèce (actif)", parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }], responses: { "200": { description: "OK" } } },
    },
    "/api/media/upload": {
      post: {
        tags: ["media"],
        summary: "Upload multipart field `file`",
        security: [{ bearerAuth: [] }],
        responses: { "201": { description: "url publique /uploads/..." } },
      },
    },
    "/api/stats/dashboard": { get: { tags: ["stats"], summary: "Statistiques dashboard", security: [{ bearerAuth: [] }], responses: { "200": { description: "OK" } } } },
    "/api/backup/export": { get: { tags: ["backup"], summary: "Export JSON", security: [{ bearerAuth: [] }], responses: { "200": { description: "Fichier JSON" } } } },
    "/api/backup/import": {
      post: { tags: ["backup"], summary: "Import JSON (remplace collections)", security: [{ bearerAuth: [] }], responses: { "200": { description: "OK" } } },
    },
  },
  components: {
    securitySchemes: {
      bearerAuth: { type: "http", scheme: "bearer", bearerFormat: "JWT" },
      cookieAuth: { type: "apiKey", in: "cookie", name: "token" },
    },
  },
} as const;
