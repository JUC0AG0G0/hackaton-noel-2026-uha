# Lutin Codé · Hackathon de Noël 2026 - UHA

**Lutin Codé** répond au sujet « Super Secret Santa » : un Secret Santa où chaque père Noël écrit une énigme : il ne découvre à qui il offre que lorsque son destinataire l'a résolue. Sujet et correspondance avec le code : [`docs/sujet.md`](docs/sujet.md).

Front React, API NestJS, base PostgreSQL. Tout se lance avec une seule commande.
Dépôt : <https://github.com/JUC0AG0G0/hackaton-noel-2026-uha>

## Démarrer (dev)

Prérequis : **Docker**. Rien d'autre à installer.

```bash
docker compose up
```

Le premier démarrage installe les dépendances (quelques minutes), puis le hot reload est actif.

| Service | URL |
| --- | --- |
| Application (front) | http://localhost:5173 |
| API | http://localhost:3000/api |
| Santé de l'API | http://localhost:3000/api/health |
| Swagger (dev uniquement) | http://localhost:3000/api/docs |
| pgAdmin | http://localhost:5050 (aucun identifiant) |
| PostgreSQL | `localhost:5432` (utilisateur et base : `hackathon`, sans mot de passe) |

**Ne lance pas `npm install` sur ta machine** : utilise `docker compose exec ...`.

```bash
docker compose up -d            # en arrière-plan
docker compose logs -f backend  # logs d'un service
docker compose down             # arrêter (les données sont gardées)
docker compose down -v          # arrêter et effacer la base
```

## Comment ça marche

1. Sur l'accueil, crée un groupe (famille, amis, collègues, classe…) : un nom, un événement et ton prénom. Tu en es l'organisateur ; les cadeaux s'ouvrent le 25 décembre, et toi seul peux changer cette heure dans ton panneau.
2. Dans ton espace, partage le **lien commun** de la famille (`/invitation/<code>`) : chacun l'ouvre, donne son prénom et reçoit son espace. Tu peux aussi inviter quelqu'un avec un **lien personnel** (`/rejoindre/<jeton>`), affiché une seule fois.
3. Chacun choisit ses refus et ses envies, puis écrit son énigme : devinette, QCM, anagramme ou cadenas (modèles fournis).
4. L'administrateur lance le tirage quand tout le monde est prêt. Les blocages (personne n'accepte d'offrir à quelqu'un) sont signalés avant.
5. Chacun résout l'énigme de son père Noël (indice après 3 essais). Le père Noël découvre alors son destinataire et ses envies.
6. Une semaine après l'ouverture des cadeaux, le groupe est supprimé automatiquement.

Sur un même appareil, on peut faire partie de **plusieurs groupes** : l'accueil liste « Mes groupes », et l'en-tête de l'espace permet de passer de l'un à l'autre (« + Autre groupe » pour en créer ou en rejoindre un nouveau).

L'espace se met à jour tout seul (toutes les 8 secondes) : nouveaux membres, tirage, énigme résolue. Chaque changement s'affiche en notification dans la page et, si le membre l'a autorisé, en notification du navigateur.

### Compte à rebours et cadeaux dématérialisés

Après le tirage, l'espace affiche un **compte à rebours jusqu'à l'ouverture des cadeaux** (le 25 décembre à minuit, ou l'heure choisie par l'organisateur dans son panneau). Une fois son destinataire révélé, chaque père Noël peut lui déposer un **cadeau dématérialisé** : un lien, une image ou une vidéo (50 Mo max, stockés dans un stockage S3 (RustFS en local)) et un petit mot. Le destinataire est prévenu, puis reçoit à l'heure d'ouverture un lien personnel vers la **page de déballage** (`/deballage`). L'expéditeur n'est jamais révélé.

### Prévenir les participants

- **E-mail** (facultatif, donné dans « Me prévenir ») et **notifications web** sur chaque appareil : bienvenue, tirage, énigme résolue, relances. Chaque message contient le **lien personnel** du participant, qui ouvre directement son espace.
- **Slack** : l'organisateur branche le webhook du canal de son groupe ; arrivées, tirage et avancement y sont annoncés (sans lien personnel).
- Bouton **Relancer** dans le panneau admin pour ceux qui font attendre le groupe.

Mise en place (Slack, Brevo ou serveur mail du VPS, clés VAPID) : [`docs/notifications.md`](docs/notifications.md). En dev, Mailpit affiche les e-mails sur http://localhost:8025 et la console RustFS (stockage S3) est sur http://localhost:9001.

### Formes d'énigmes

Devinette, QCM, anagramme, cadenas, message codé (César, avec roue de décodage), rébus emoji et mot mystère, avec plus de vingt modèles originaux et un aperçu en direct de ce que verra le destinataire. Le texte à décoder est calculé par le serveur ; la solution n'en sort jamais.

### Espace d'administration (`/admin`)

Réservé à l'organisation : liste de toutes les familles avec leur avancement, suppression, et **reconduction l'année suivante** (mêmes membres, intérêts et refus, nouvelle date, énigmes remises à zéro, nouveaux liens). Le jeton est la variable `ADMIN_TOKEN` du backend (`dev` en local) ; sans elle, l'administration est désactivée.

### API

| Route | Rôle |
| --- | --- |
| `POST /api/familles` | Crée une famille et son administrateur, renvoie son jeton |
| `GET /api/invitations/:code` · `POST /api/invitations/:code` | Lien commun : infos de la famille, inscription avec son prénom |
| `POST /api/famille/invitation` | Change le lien commun (admin) |
| `PUT /api/moi/contact` · `GET /api/push/cle` · `POST`/`DELETE /api/moi/push` | E-mail facultatif, abonnement aux notifications web |
| `PUT /api/famille/slack` · `POST /api/famille/relance` | Canal Slack du groupe, relance des retardataires (admin) |
| `GET /api/moi/cadeaux` · `PUT`/`DELETE /api/moi/cadeau` · `POST /api/moi/cadeau/ouvrir` · `GET /api/moi/cadeau/fichier` | Cadeau dématérialisé : dépôt (multipart), déballage, fichier |
| `PUT /api/famille/ouverture` | Heure d'ouverture des cadeaux (admin) |
| `GET /api/moi` | Espace du membre (jamais de solution ni de destinataire caché) |
| `PUT /api/moi/preferences` | Refus et intérêts |
| `PUT /api/moi/enigme` | Énigme du père Noël (solution stockée en empreinte salée) |
| `POST /api/moi/reponse` | Répond à l'énigme de son père Noël |
| `POST /api/famille/membres` · `DELETE /api/famille/membres/:id` | Inviter, retirer (admin) |
| `GET /api/famille/etat` · `POST /api/famille/tirage` | Suivi des inscriptions et tirage (admin) |
| `POST /api/famille/membres/:id/lien` | Nouveau lien pour un membre qui a perdu le sien (admin) |
| `GET /api/admin/familles` · `DELETE /api/admin/familles/:id` · `POST /api/admin/familles/:id/reconduire` | Administration globale (jeton `ADMIN_TOKEN`) |

Authentification : `Authorization: Bearer <jeton du lien personnel>`.

## Stack

| Partie | Techno |
| --- | --- |
| Front | React 19, React Router, TypeScript, Vite, Tailwind CSS v4 |
| Back | NestJS, TypeScript, TypeORM, `class-validator`, Swagger (dev) |
| Base | PostgreSQL 17 (+ pgAdmin en dev) |
| Prod | nginx (front compressé, proxy `/api`), Docker Compose, déploiement GitHub Actions |

## Structure

```
.
├── backend/            API NestJS (préfixe /api)
│   └── src/            tirage/ (répartition), enigmes/ (formes, empreintes), familles/ (API, purge), common/
├── frontend/           React + Vite + Tailwind
│   └── src/            router.tsx, pages/ (Accueil, Espace, Rejoindre…), espace/ (préférences, énigmes, admin), api.ts
├── docs/               sujet, planning, notes
├── pgadmin/            serveur pgAdmin pré-déclaré
├── docker-compose.yml       dev
├── docker-compose.prod.yml  prod
└── .github/workflows/       CI/CD
```

## Ajouter une page, un module, une dépendance

- **Page** : crée `frontend/src/pages/MaPage.tsx`, ajoute une ligne dans `router.tsx` (et un lien dans `components/PiedDePage.tsx` si besoin).
- **Module back** : `docker compose exec backend npx nest g resource nom`, puis vérifie qu'il est importé dans `app.module.ts`.
- **Dépendance** : `docker compose exec frontend npm install nom` (ou `backend`), puis commite le `package-lock.json`.

## Tests et qualité

```bash
docker compose exec backend npm run test:ci    # couverture ≥ 80 %
docker compose exec frontend npm run test:ci
```

La CI (`.github/workflows/ci.yml`) lance typage, tests (≥ 80 %) et build sur chaque PR, puis déploie `main` sur le runner self-hosted (secrets à créer : `APP_PORT`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`, `DB_SYNC`, `ADMIN_TOKEN` pour l'espace d'administration, et `SITE_URL` (adresse publique en `https://…`) pour les aperçus de partage).

## Git : une branche par personne, une PR par idée

```bash
git switch main && git pull
git switch -c feat/ma-fonctionnalite
git add <fichiers> && git commit -m "feat(front): ajoute la page équipe"
git push -u origin feat/ma-fonctionnalite
```

Puis PR vers `main`, checks verts, merge commit. Détails dans [`AGENTS.md`](AGENTS.md).

## Easter egg

- Sur n'importe quelle page, tape ↑ ↑ ↓ ↓ ← → ← → B A.
- Le **Gobe-Cadeaux** (une boule de poils verte qui chaparde les cadeaux) tombe de temps en temps avec la neige (au milieu des pères Noël et des cadeaux) : clique dessus pour ouvrir le mini-jeu « Sauve les cadeaux ! ». Idée originale de Leila.

## À compléter

- `frontend/src/legal-info.ts` : éditeur, e-mail, hébergeur, domaine
- `docs/planning.md` (rôles de l'équipe)
- nom du runner dans `ci.yml` (`[self-hosted, hackathon]`) si le déploiement est utilisé
