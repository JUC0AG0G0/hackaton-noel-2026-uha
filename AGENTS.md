# Instructions pour les agents de code

Source unique des consignes pour tous les agents IA (Claude Code, Codex, Copilot, Cursor…). `CLAUDE.md` renvoie ici : modifie ce fichier, pas les copies.

Langue : réponds, commente et écris les messages de commit **en français**.

## Le projet

Hackathon de Noël 2026 de l'UHA : **Lutin Codé**, notre réponse au sujet « Super Secret Santa » (sujet complet dans `docs/sujet.md`). Rendu présenté à 16h.

Règle métier critique : **aucune donnée sensible ne part au front**. La solution d'une énigme n'existe qu'en empreinte salée (`enigmes/enigmes.ts`), la vérification se fait côté API, `destinataireId` n'est jamais sérialisé, et le nom du père Noël n'est jamais renvoyé à son destinataire. Toute nouvelle route doit respecter ça (les tests de `familles.spec.ts` le vérifient).

| Partie | Dossier | Techno |
| --- | --- | --- |
| Front | `frontend/` | React 19, React Router 7, TypeScript, Vite 7, Tailwind CSS v4 |
| Back | `backend/` | NestJS 11, TypeORM, `class-validator`, Swagger (dev), préfixe `/api` |
| Base | `docker-compose.yml` | PostgreSQL 17 (+ pgAdmin en dev) |
| Prod | `docker-compose.prod.yml` | nginx (front + proxy `/api`), déploiement GitHub Actions |

## Règles absolues

1. **Aucun secret en dur** : pas de mot de passe, token, clé d'API ni URL avec identifiants dans le code, les Dockerfiles, les compose ou les tests. La prod lit tout depuis les secrets GitHub. Les fichiers `.env*` ne sont jamais commités.
2. **`main` est protégée** : pas de push direct ni de force-push. Branche + pull request, mergée quand les checks « Backend » et « Frontend » sont verts.
3. **Conteneurs non-root** : le backend tourne avec `USER node`, le front avec `nginxinc/nginx-unprivileged` (port 8080).
4. **Dépendances** : toujours `npm ci --ignore-scripts` (CI, Dockerfiles). Jamais de script `postinstall`.
5. **Git** : l'utilisateur fait lui-même les commits et les push. L'agent propose les commandes, ne les exécute pas.

## Qualité

- **Tests obligatoires** avec tout nouveau code : Vitest + `@vitest/coverage-v8`, **couverture ≥ 80 %**.
  - `npm run test:ci` échoue sous 80 % (lignes, instructions, fonctions, branches). Le seuil reste dans ce script, jamais dans `vitest.config`.
  - Front : `frontend/src/**/*.test.{ts,tsx}` (jsdom, Testing Library). Back : `backend/src/**/*.spec.ts` (node, SWC pour les décorateurs).
- Ne désactive, ne saute (`.skip`) ni ne supprime jamais un test pour faire passer la CI.
- Pas de code mort ni de duplication ; fonctions courtes. Pas de `Math.random` pour de la logique sensible.
- Petits commits atomiques et petites PR (une idée par PR), mergées souvent.

## Commandes

Tout tourne dans Docker. **Pas de `npm install` sur la machine hôte** (binaires Linux/macOS mélangés) : passe par `docker compose exec`.

```bash
docker compose up -d                               # lancer le dev (hot reload)
docker compose exec backend npm run typecheck
docker compose exec backend npm test               # ou npm run test:cov
docker compose exec frontend npm run typecheck
docker compose exec frontend npm test
docker compose exec backend npm install <paquet>   # ajouter une dépendance (commite le lockfile)
```

Hors Docker (CI, conteneur Linux) : dans `backend/` ou `frontend/`, `npm ci --ignore-scripts` puis `npm run typecheck`, `npm run test:ci`, `npm run build` (les étapes de `.github/workflows/ci.yml`).

## Conventions

- **Branches** : `type/description-courte` (ex. `feat/page-equipe`). **Commits** : `type(zone): description` en français (`feat`, `fix`, `test`, `docs`, `refactor`, `chore`, `ci`; zones `front`, `back`, `infra`…).
- **Front** : une page = un fichier dans `frontend/src/pages/` + une ligne dans `router.tsx`. Tailwind dans le TSX, ou CSS Modules à côté du composant.
- **Back** : un module NestJS par domaine, importé dans `app.module.ts`. Entrées validées par des DTO `class-validator`, documentées avec Swagger. Erreurs au format `ErreurDto` (`common/`).
- **Base** : schéma généré depuis les entités TypeORM (`DB_SYNC=true`), pas de migrations. Données de départ éventuelles dans `backend/src/seed/`.
- **Accessibilité** : textes alternatifs, navigation clavier, contrastes suffisants.
- **Pages légales** : `legal-info.ts` à compléter ; si une fonctionnalité collecte des données, mettre à jour la politique de confidentialité.

## Avant d'ouvrir une PR

- [ ] typecheck, tests et build passent dans `backend/` et `frontend/`
- [ ] tests ajoutés pour le nouveau code (≥ 80 %)
- [ ] aucun secret, aucun `.env` dans le diff
- [ ] PR petite, titre au format des commits
