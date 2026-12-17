# CLAUDE.md

Les consignes du projet sont dans `AGENTS.md`, partagé par tous les agents : lis-le et respecte-le. Points critiques :

1. Aucun secret en dur, pas de push sur `main`, jamais casser `main` volontairement.
2. Avant chaque push : typecheck, build et `npm run test:ci` (≥ 80 %) dans `backend/` et `frontend/` ; tout nouveau code avec ses tests.
3. Ne jamais faire de commit ni de push à la place de l'utilisateur : il fait lui-même les actions git, donne-lui les commandes.
4. Petits commits réguliers, PR à description courte, merge commit (pas de squash).

@AGENTS.md
