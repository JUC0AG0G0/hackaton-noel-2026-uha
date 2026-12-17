# Sujet : Super Secret Santa (hackathon de Noël 2026, UHA)

Notre projet s'appelle **Lutin Codé**.

Un Secret Santa pour les grandes familles fans d'escape game : chaque futur père Noël rédige une énigme et ne découvre à qui il offre un cadeau qu'une fois son énigme résolue par cette personne.

## Fonctionnement demandé

1. Un utilisateur crée une **famille** pour un événement à une date précise et en devient l'administrateur.
   - Il invite les membres.
   - Chaque membre s'identifie, peut refuser d'offrir à certaines personnes, coche les domaines de cadeaux qui l'intéressent et rédige son énigme.
2. Quand tout le monde est prêt, l'administrateur lance la **répartition** des pères Noël. Chaque membre reçoit l'énigme de son père Noël et peut y répondre.
3. Une fois l'énigme résolue, le père Noël voit à qui il offre.
4. Après l'événement, la famille est **détruite automatiquement**.

> **Notre variante** : le destinataire est connu dès la répartition (le père Noël peut préparer son cadeau), et l'énigme se joue au moment d'ouvrir les cadeaux : on ne déballe le sien qu'après avoir résolu l'énigme de son père Noël.

## Contraintes

- Un membre n'est le père Noël que d'une personne.
- Les refus sont respectés absolument.
- Plusieurs formes d'énigmes.
- Technologies libres.
- Anti-triche : les données sensibles (père Noël encore caché, solution d'énigme) ne transitent jamais par le front.

## Rendu

Projet finalisé et présenté sur une seule machine à **16h**.

## Bonus

Charte graphique de Noël · easter eggs (sans le nom d'une autre fête) · déploiement sur un serveur de la formation · UX qui facilite l'organisation (le cousin que personne ne veut gâter) · espace d'administration global · responsive · notifications · énigmes et éléments originaux.

## Où c'est fait dans le code

| Exigence | Implémentation |
| --- | --- |
| Famille, admin, invitations | `backend/src/familles/` (lien personnel `/rejoindre/<jeton>`, jeton stocké haché) |
| Refus, intérêts, énigme | `PUT /api/moi/preferences`, `PUT /api/moi/enigme` ; front `frontend/src/espace/` |
| Un père Noël par personne, refus respectés | `backend/src/tirage/tirage.ts` (retour arrière, hasard cryptographique) |
| Cousin que personne ne veut gâter | `analyser()` + alertes du panneau admin avant le tirage |
| 7 formes d'énigmes, plus de 20 modèles | devinette, QCM, anagramme, cadenas, message codé (César), rébus emoji, mot mystère, avec aperçu en direct (`backend/src/enigmes/`, modèles originaux dans `frontend/src/modeles-enigmes.ts`) |
| Anti-triche | solution gardée en empreinte SHA-256 salée, vérifiée côté serveur ; le destinataire n'est renvoyé qu'après résolution ; le nom du père Noël n'est jamais renvoyé |
| Destruction automatique | `PurgeService` : chaque heure, suppression des groupes une semaine après l'ouverture des cadeaux (Noël par défaut, heure modifiable par l'organisateur) |
| Pas seulement en famille | vocabulaire général (« groupe ») : famille, amis, collègues ou classe |
| Charte de Noël, responsive | thème « pull de Noël moche » (`frontend/src/noel.css`) : mailles de tricot, frise pixel (rennes, sapins, flocons), guirlande qui clignote, étiquettes cousues, polices auto-hébergées Bungee et Pixelify Sans |
| Easter eggs | code secret ↑ ↑ ↓ ↓ ← → ← → B A (« papillote surprise ») ; le Gobe-Cadeaux qui tombe avec la neige ouvre le mini-jeu « Sauve les cadeaux ! » (idée de Leila) ; des pères Noël tombent avec la neige |
| Espace d'administration | `/admin` + `backend/src/admin/` : toutes les familles, suppression, reconduction d'une année sur l'autre |
| Notifications | e-mails SMTP et notifications web (push, autorisation demandée à l'entrée dans l'espace) avec lien personnel, relances (`backend/src/notifications/`, `frontend/public/sw.js`) ; espace mis à jour automatiquement avec notifications dans la page |
| Compte à rebours et cadeaux dématérialisés | compte à rebours jusqu'à l'ouverture (Noël ou date de l'organisateur), lien / image / vidéo stockés dans un stockage S3 (RustFS), page de déballage (`backend/src/cadeaux/`, `frontend/src/pages/Deballage.tsx`) |
| Déploiement | `docker-compose.prod.yml` + job `deploy` de la CI sur le runner self-hosted |
