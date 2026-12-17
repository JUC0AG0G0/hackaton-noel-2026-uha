# Hackathon de Noël 2026 - UHA

Base de projet : front React, API NestJS, base PostgreSQL. Tout se lance avec une seule commande.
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
│   └── src/            main.ts, app.module.ts, health.controller.ts, common/ (erreurs, pagination)
├── frontend/           React + Vite + Tailwind
│   └── src/            router.tsx, pages/, components/, legal-info.ts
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

La CI (`.github/workflows/ci.yml`) lance typage, tests (≥ 80 %) et build sur chaque PR, puis déploie `main` sur le runner self-hosted (secrets à créer : `APP_PORT`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`, `DB_SYNC`).

## Git : une branche par personne, une PR par idée

```bash
git switch main && git pull
git switch -c feat/ma-fonctionnalite
git add <fichiers> && git commit -m "feat(front): ajoute la page équipe"
git push -u origin feat/ma-fonctionnalite
```

Puis PR vers `main`, checks verts, merge commit. Détails dans [`AGENTS.md`](AGENTS.md).

## À compléter

- `frontend/src/legal-info.ts` : éditeur, e-mail, hébergeur, domaine
- `docs/sujet.md` et `docs/planning.md`
- nom du runner dans `ci.yml` (`[self-hosted, hackathon]`) si le déploiement est utilisé
