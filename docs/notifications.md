# Mettre en place les notifications

Trois canaux, tous facultatifs et indépendants. Sans configuration, le site fonctionne : il n'envoie simplement rien.

| Canal | Pour qui | Contenu | Lien personnel |
| --- | --- | --- | --- |
| E-mail | chaque participant qui a donné son adresse | bienvenue, tirage, énigme résolue, relances | oui |
| Notification web | chaque appareil qui l'a activée | tirage, énigme résolue, relances | oui |
| Slack | le canal du groupe (webhook) | arrivées, tirage, avancement, relances | **non** (message public) |

Les liens personnels (`/rejoindre/<jeton>`) ouvrent directement l'espace du participant, sans rien ressaisir. Pour pouvoir les renvoyer, le serveur garde une copie **chiffrée** de chaque jeton (AES-256-GCM) avec la clé `APP_SECRET`.

## 0. La clé `APP_SECRET` (indispensable pour les liens personnels)

```bash
openssl rand -base64 32
```

Mets le résultat dans le secret GitHub `APP_SECRET`. Ne la change plus ensuite : les liens déjà chiffrés deviendraient illisibles (les messages pointeraient alors vers `/espace`). Les membres inscrits **avant** l'ajout de la clé reçoivent aussi un lien vers `/espace` ; un « Nouveau lien » depuis le panneau admin règle ça.

`SITE_URL` vaut par défaut `https://hackathon-noel-2026-uha.julescorneille.fr` dans `docker-compose.prod.yml`.

## 1. Slack : un webhook par groupe

Chaque organisateur branche **son** canal depuis son espace (Espace administrateur → « Webhook Slack du canal »).

1. Va sur <https://api.slack.com/apps> → **Create New App** → **From scratch**. Nom : « Lutin Codé », choisis ton espace de travail.
2. Menu **Incoming Webhooks** → active **Activate Incoming Webhooks**.
3. **Add New Webhook to Workspace** → choisis le canal (ex. `#secret-santa`) → **Autoriser**.
4. Copie l'URL `https://hooks.slack.com/services/…` et colle-la dans le panneau admin du groupe → **Brancher Slack**.
5. Un message de test « Lutin Codé est branché sur ce canal » apparaît dans le canal.

Une URL de webhook = un canal. Pour un autre canal, refais l'étape 3. Le serveur n'accepte que les adresses `https://hooks.slack.com/services/…` et ne renvoie jamais l'URL au navigateur.

## 2. E-mails par SMTP

Le backend envoie par n'importe quel serveur SMTP. Secrets GitHub :

| Secret | Exemple |
| --- | --- |
| `SMTP_HOST` | `smtp-relay.brevo.com` |
| `SMTP_PORT` | `587` (STARTTLS) ou `465` (TLS direct) |
| `SMTP_USER` | identifiant SMTP |
| `SMTP_PASS` | mot de passe / clé SMTP |
| `MAIL_FROM` | `Lutin Codé <santa@julescorneille.fr>` |

### Option A (recommandée) : Brevo, gratuit jusqu'à 300 e-mails par jour

1. Crée un compte sur <https://www.brevo.com>.
2. **Expéditeurs, domaines et IP dédiées → Domaines → Ajouter un domaine** : `julescorneille.fr`. Brevo donne des enregistrements DNS (code Brevo, DKIM, DMARC) : ajoute-les dans la zone DNS de ton domaine (chez ton registrar ou sur ton VPS), puis **Vérifier**. Sans ça, les mails finissent en spam.
3. **Expéditeurs → Ajouter un expéditeur** : `santa@julescorneille.fr`.
4. **SMTP & API → onglet SMTP** : note le serveur (`smtp-relay.brevo.com`), le port (`587`), l'identifiant, et **Générer une nouvelle clé SMTP** (c'est le mot de passe).
5. Renseigne les secrets GitHub ci-dessus, puis pousse sur `main` (ou relance le dernier déploiement).

### Option B : ton propre serveur mail sur le VPS

Possible, mais plus long et plus fragile : beaucoup d'hébergeurs bloquent le port 25 sortant, et une IP de VPS sans réputation part souvent en spam.

1. Vérifie que le port 25 sortant est ouvert (`nc -vz gmail-smtp-in.l.google.com 25` depuis le VPS) ; chez OVH, il faut parfois le débloquer.
2. Installe un serveur complet en conteneur, par exemple [docker-mailserver](https://docker-mailserver.github.io/docker-mailserver/latest/) (ou Mailcow si tu veux une interface).
3. DNS du domaine : enregistrement `MX` vers le VPS, `SPF` (`v=spf1 mx -all`), clé `DKIM` générée par le serveur, `DMARC` (`v=DMARC1; p=quarantine`), et le **reverse DNS** (PTR) de l'IP du VPS vers le nom du serveur (dans le manager OVH).
4. Crée un compte `santa@julescorneille.fr`, puis secrets : `SMTP_HOST` = nom du serveur (ou `host.docker.internal` / l'IP privée si même machine), `SMTP_PORT=587`, `SMTP_USER` / `SMTP_PASS` du compte.
5. Teste ton score sur <https://www.mail-tester.com> (vise 9/10 ou plus).

Compromis possible : garder Postfix sur le VPS mais **relayer** les envois par Brevo (option A) pour la délivrabilité.

### En développement

`docker compose up` lance **Mailpit** : tous les e-mails s'affichent sur <http://localhost:8025>, rien ne part vers de vraies adresses.

## 3. Notifications web (comme Instagram sur le web)

Elles arrivent même site fermé, sur ordinateur (Chrome, Edge, Firefox, Safari) et Android. **Sur iPhone/iPad** (iOS 16.4 ou plus), il faut d'abord ajouter le site à l'écran d'accueil (Partager → « Sur l'écran d'accueil »), puis activer les notifications depuis l'icône. Le site doit être en HTTPS (c'est le cas).

1. Génère une paire de clés VAPID (une seule fois) :
   ```bash
   npx web-push generate-vapid-keys
   ```
2. Secrets GitHub : `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, et `VAPID_SUBJECT` = `mailto:ton-adresse@exemple.fr` (contact exigé par les services de notification).
3. Redéploie. Dans son espace, chaque participant clique « Activer les notifications sur cet appareil ».

Ne change pas les clés ensuite : les appareils déjà abonnés ne recevraient plus rien (ils devraient se réabonner).

## 4. Cadeaux dématérialisés : stockage S3 (RustFS local)

Les images et vidéos offertes sont stockées dans un stockage compatible S3, **RustFS**, lancé à côté de l'application. MinIO ne publie plus d'images Docker depuis fin 2025 : RustFS le remplace sans rien changer au code. Le stockage est lancé par (`docker-compose.prod.yml`), jamais exposé sur Internet : le destinataire les récupère par l'API, avec son lien personnel, et seulement après l'heure d'ouverture. Les liens offerts n'ont pas besoin de stockage.

1. Choisis deux identifiants : `openssl rand -hex 12` pour l'utilisateur, `openssl rand -base64 30` pour le mot de passe.
2. Secrets GitHub : `S3_ACCESS_KEY` (utilisateur) et `S3_SECRET_KEY` (mot de passe). Le même couple sert à créer le stockage et à s'y connecter ; le compartiment `cadeaux` est créé au démarrage.
3. Pour un S3 externe (AWS, Scaleway, OVH Object Storage…), ajoute aussi `S3_ENDPOINT` (et éventuellement `S3_REGION`, `S3_BUCKET`).
4. **Taille des envois** : nginx du conteneur accepte 55 Mo. Si un reverse proxy est devant (celui de Let's Encrypt sur ton VPS), autorise aussi des corps assez gros, par exemple `client_max_body_size 55m;` dans son bloc `server`.

Sauvegarde : le volume Docker `cadeaux` contient les fichiers ; ils sont inutiles après la fête et peuvent être effacés avec le groupe.

En dev, `docker compose up` lance RustFS ; sa console est sur <http://localhost:9001> (utilisateur `santa`, mot de passe `santa-dev-only`).

## Récapitulatif des secrets GitHub

`APP_SECRET`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM`, `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`, `S3_ACCESS_KEY`, `S3_SECRET_KEY` (+ `S3_ENDPOINT` pour un S3 externe) (en plus de ceux du déploiement : `APP_PORT`, `POSTGRES_*`, `DB_SYNC`, `ADMIN_TOKEN`, `SITE_URL`).
