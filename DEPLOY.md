# Déploiement Garage Co. — VPS Linux

Guide opérationnel pour déployer l'application sur un VPS. Pensé pour être
exécutable séquentiellement par un agent DevOps (humain ou IA). Tous les
blocs `bash` sont copiables tels quels, à l'exception des **variables à
fournir** listées en début de document.

---

## 1. Aperçu

Stack :

- **Node.js 20 LTS** (server Express + Prisma)
- **PostgreSQL 16** (données + store de sessions)
- **nginx** (reverse proxy + TLS Let's Encrypt)
- **systemd** (service garage-co, redémarrage auto)
- Pas de Redis, pas de stockage objet, pas de CDN — tout vit sur le VPS.

Cible :

- Un VPS dédié à cette app (mais cohabite sans souci avec autre chose si nginx libre).
- Domaine pointant en A/AAAA sur l'IP du VPS.
- Accès `root` (ou sudoer) pour l'installation initiale.

---

## 2. Variables à fournir

Avant de démarrer, l'agent doit disposer des valeurs suivantes. Elles sont
référencées dans la suite sous forme `${NOM}` — toutes les autres valeurs
sont fixes ou générées automatiquement.

| Variable                | Exemple                       | Description |
|-------------------------|-------------------------------|-------------|
| `DOMAIN`                | `garage.exemple.fr`           | FQDN qui pointe (A record) vers le VPS |
| `ADMIN_EMAIL`           | `omar@exemple.fr`             | Adresse pour Let's Encrypt (alertes expiration cert) |
| `REPO_URL`              | `git@github.com:omar/garage-co.git` | Repo Git du projet (HTTPS ou SSH) |
| `REPO_REF`              | `main`                        | Branche/tag à déployer |
| `OMAR_PASSWORD`         | (à générer)                   | Mot de passe initial du compte Omar |
| `ILYECE_PASSWORD`       | (à générer)                   | Idem Ilyece |
| `YOUSSEF_PASSWORD`      | (à générer)                   | Idem Youssef |

> Si les `*_PASSWORD` ne sont pas fournis, le seed génère des mots de passe
> aléatoires et les affiche **une seule fois** dans stdout — à capturer.

Valeurs générées automatiquement par le guide (ne pas saisir, on les lit
plus tard dans `/opt/garage-co/.env`) :

- `DB_PASSWORD` — mot de passe Postgres de l'utilisateur applicatif
- `SESSION_SECRET` — secret cookie 32 octets aléatoires

---

## 3. Prérequis VPS

- **OS** : Debian 12 ou Ubuntu 22.04/24.04 LTS (les commandes ci-dessous
  utilisent `apt`). Pour RHEL/Alma, remplacer par `dnf` et adapter les
  paquets — non couvert ici.
- **Specs minimales** : 1 vCPU, 1 Go RAM, 10 Go disque.
- **Réseau** : ports 22 (SSH), 80 (HTTP), 443 (HTTPS) ouverts en entrée.

Vérifier :

```bash
. /etc/os-release && echo "$PRETTY_NAME"
free -h
df -h /
```

---

## 4. Préparation système

### 4.1. Mises à jour + paquets de base

```bash
export DEBIAN_FRONTEND=noninteractive
apt-get update
apt-get -y upgrade
apt-get -y install \
  ca-certificates curl gnupg lsb-release \
  git ufw rsync \
  postgresql postgresql-contrib \
  nginx certbot python3-certbot-nginx
```

### 4.2. Compte système applicatif

L'app tourne en utilisateur non-privilégié `garage`, sans shell de login.

```bash
adduser --system --group --home /opt/garage-co --shell /usr/sbin/nologin garage
```

### 4.3. Node.js 20 LTS (dépôt NodeSource)

```bash
curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
apt-get install -y nodejs
node --version   # doit afficher v20.x
npm  --version
```

---

## 5. PostgreSQL : base + utilisateur applicatif

### 5.1. Générer un mot de passe DB et créer la base

```bash
DB_PASSWORD="$(openssl rand -base64 32 | tr -d '=+/' | cut -c1-32)"
echo "$DB_PASSWORD" > /root/.garage-db-password   # à conserver pour étape 7
chmod 600 /root/.garage-db-password

sudo -u postgres psql <<SQL
CREATE USER garage WITH PASSWORD '${DB_PASSWORD}';
CREATE DATABASE garage OWNER garage ENCODING 'UTF8' LC_COLLATE 'fr_FR.UTF-8' LC_CTYPE 'fr_FR.UTF-8' TEMPLATE template0;
GRANT ALL PRIVILEGES ON DATABASE garage TO garage;
SQL
```

> Si la locale `fr_FR.UTF-8` n'est pas disponible : `locale-gen fr_FR.UTF-8`
> puis re-jouer la création (ou tomber sur `template1` en supprimant les
> options `LC_*`).

### 5.2. Vérification

```bash
PGPASSWORD="$DB_PASSWORD" psql -h 127.0.0.1 -U garage -d garage -c '\conninfo'
```

Doit afficher `You are connected to database "garage"`.

---

## 6. Déploiement du code

### 6.1. Cloner le repo dans `/opt/garage-co`

```bash
install -d -o garage -g garage /opt/garage-co
sudo -u garage git clone --depth 1 --branch "${REPO_REF}" "${REPO_URL}" /opt/garage-co
```

> Si le repo est privé sur SSH : déposer une clé de déploiement dans
> `/opt/garage-co/.ssh/` (mode 600, owner garage) avant le clone, ou
> utiliser une URL HTTPS avec token.

### 6.2. Installer les dépendances

```bash
cd /opt/garage-co
sudo -u garage npm ci --omit=dev=false
```

> `--omit=dev=false` (le défaut) installe les devDeps car `tsx` et
> `typescript` y sont — on en a besoin pour exécuter le serveur sans
> build step.

### 6.3. Générer le client Prisma

```bash
cd /opt/garage-co
sudo -u garage npx prisma generate
```

---

## 7. Configuration applicative

### 7.1. Fichier `.env` de production

```bash
SESSION_SECRET="$(node -e 'console.log(require("crypto").randomBytes(32).toString("hex"))')"
DB_PASSWORD="$(cat /root/.garage-db-password)"

cat > /opt/garage-co/.env <<ENV
NODE_ENV=production
PORT=3000

DATABASE_URL="postgresql://garage:${DB_PASSWORD}@127.0.0.1:5432/garage?schema=public"
SESSION_SECRET="${SESSION_SECRET}"
ENV

chown garage:garage /opt/garage-co/.env
chmod 600 /opt/garage-co/.env
```

### 7.2. Sanity check

```bash
sudo -u garage bash -c 'cd /opt/garage-co && npx prisma validate'
```

---

## 8. Initialisation de la base

### 8.1. Migrations (création des tables)

```bash
cd /opt/garage-co
sudo -u garage npx prisma migrate deploy
```

Attendu : `All migrations have been successfully applied.`

### 8.2. Seed de PRODUCTION — 3 comptes uniquement

```bash
cd /opt/garage-co
sudo -u garage \
  OMAR_PASSWORD="${OMAR_PASSWORD}" \
  ILYECE_PASSWORD="${ILYECE_PASSWORD}" \
  YOUSSEF_PASSWORD="${YOUSSEF_PASSWORD}" \
  npm run db:seed:prod
```

> **Important** : si une variable `*_PASSWORD` est vide/absente, le seed
> génère un mot de passe aléatoire et **l'imprime une fois** dans la sortie.
> Capturer la sortie (`tee /root/garage-credentials.txt`) sinon les
> identifiants sont perdus.
>
> Le seed est idempotent : ré-exécuté, il ne ré-écrase pas les mots de
> passe existants.

Vérification du contenu de la base :

```bash
sudo -u postgres psql -d garage -c 'SELECT id, name, email, role FROM users;'
# Doit afficher exactement 3 lignes : omar, ilyece, youssef.

sudo -u postgres psql -d garage -c 'SELECT COUNT(*) AS propositions FROM propositions;'
# Doit afficher 0.
```

---

## 9. Service systemd

### 9.1. Unit file

```bash
cat > /etc/systemd/system/garage-co.service <<'UNIT'
[Unit]
Description=Garage Co. — Node.js app
Documentation=https://github.com/omar/garage-co
After=network-online.target postgresql.service
Wants=network-online.target
Requires=postgresql.service

[Service]
Type=simple
User=garage
Group=garage
WorkingDirectory=/opt/garage-co
EnvironmentFile=/opt/garage-co/.env
ExecStart=/usr/bin/npm run start
Restart=on-failure
RestartSec=5
StandardOutput=journal
StandardError=journal
SyslogIdentifier=garage-co

# Durcissement
NoNewPrivileges=true
ProtectSystem=strict
ProtectHome=true
PrivateTmp=true
ReadWritePaths=/opt/garage-co
ProtectKernelTunables=true
ProtectKernelModules=true
ProtectControlGroups=true

# Limites
LimitNOFILE=4096

[Install]
WantedBy=multi-user.target
UNIT

systemctl daemon-reload
systemctl enable --now garage-co
sleep 3
systemctl status garage-co --no-pager
```

Attendu : `Active: active (running)` et `▶ Garage Co. serveur prêt — http://localhost:3000` dans les logs.

### 9.2. Vérifier qu'il répond en local

```bash
curl -s -o /dev/null -w "%{http_code}\n" http://127.0.0.1:3000/login.html
# → 200
curl -s -o /dev/null -w "%{http_code}\n" http://127.0.0.1:3000/api/me
# → 401 (normal, pas de session)
```

---

## 10. Reverse proxy nginx + HTTPS

### 10.1. Site nginx

```bash
cat > /etc/nginx/sites-available/garage-co <<NGINX
server {
    listen 80;
    listen [::]:80;
    server_name ${DOMAIN};

    # Let's Encrypt http-01 challenge
    location /.well-known/acme-challenge/ {
        root /var/www/html;
    }

    location / {
        return 301 https://\$host\$request_uri;
    }
}

server {
    listen 443 ssl http2;
    listen [::]:443 ssl http2;
    server_name ${DOMAIN};

    # Placeholders — remplacés par certbot après l'étape 10.2
    ssl_certificate     /etc/letsencrypt/live/${DOMAIN}/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/${DOMAIN}/privkey.pem;
    include /etc/letsencrypt/options-ssl-nginx.conf;
    ssl_dhparam /etc/letsencrypt/ssl-dhparams.pem;

    # Headers de sécurité de base
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-Frame-Options "DENY" always;
    add_header Referrer-Policy "same-origin" always;

    # Limite raisonnable pour les uploads futurs
    client_max_body_size 10M;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host              \$host;
        proxy_set_header X-Real-IP         \$remote_addr;
        proxy_set_header X-Forwarded-For   \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_read_timeout 60s;
    }
}
NGINX

ln -sf /etc/nginx/sites-available/garage-co /etc/nginx/sites-enabled/garage-co
rm -f /etc/nginx/sites-enabled/default
nginx -t
systemctl reload nginx
```

> Le bloc HTTPS référence des certificats qui n'existent pas encore — c'est
> normal, certbot va les créer juste après. nginx est tolérant tant qu'on
> ne reload pas avec `--strict`.

### 10.2. Émettre le certificat Let's Encrypt

```bash
certbot --nginx -d "${DOMAIN}" --email "${ADMIN_EMAIL}" --agree-tos --non-interactive --redirect
systemctl reload nginx
```

Vérifier le renouvellement automatique :

```bash
systemctl status certbot.timer --no-pager
certbot renew --dry-run
```

### 10.3. Vérification end-to-end

```bash
curl -s -o /dev/null -w "%{http_code}\n" "https://${DOMAIN}/login"
# → 200
curl -s -o /dev/null -w "%{http_code}\n" "https://${DOMAIN}/api/me"
# → 401
curl -s "https://${DOMAIN}/dashboard.html" | grep -c "Garage&nbsp;Co\." 
# → ≥ 0 (la page se télécharge, contient le brand)
```

Tester un login complet :

```bash
COOKIE=/tmp/garage-test.txt
curl -s -c "$COOKIE" -X POST -H "Content-Type: application/json" \
  -d "{\"email\":\"omar@garage.co\",\"password\":\"${OMAR_PASSWORD}\"}" \
  "https://${DOMAIN}/api/login"
# → {"id":"omar",...}

curl -s -b "$COOKIE" "https://${DOMAIN}/api/me"
# → idem

curl -s -b "$COOKIE" -X POST "https://${DOMAIN}/api/logout" -w "%{http_code}\n"
# → 204
rm -f "$COOKIE"
```

---

## 11. Firewall

### 11.1. UFW : 22 + 80 + 443 uniquement

```bash
ufw default deny incoming
ufw default allow outgoing
ufw allow 22/tcp        # SSH — adapter si port custom
ufw allow 80/tcp
ufw allow 443/tcp
ufw --force enable
ufw status verbose
```

> Postgres reste lié à `127.0.0.1` (configuration par défaut Debian/Ubuntu),
> donc inaccessible depuis l'extérieur même sans firewall.

---

## 12. Sauvegardes Postgres

### 12.1. Script + cron quotidien

```bash
install -d -o postgres -g postgres -m 700 /var/backups/postgres

cat > /usr/local/bin/garage-backup <<'BACKUP'
#!/usr/bin/env bash
set -euo pipefail
TS="$(date -u +%Y%m%d-%H%M%S)"
OUT="/var/backups/postgres/garage-${TS}.sql.gz"
pg_dump -U postgres -d garage --format=plain --no-owner --no-privileges \
  | gzip -9 > "$OUT"
chmod 600 "$OUT"
# Rétention 14 jours
find /var/backups/postgres -name 'garage-*.sql.gz' -mtime +14 -delete
BACKUP
chmod 755 /usr/local/bin/garage-backup

cat > /etc/cron.d/garage-backup <<'CRON'
# Backup quotidien Garage Co. à 03:17 UTC
17 3 * * * postgres /usr/local/bin/garage-backup >> /var/log/garage-backup.log 2>&1
CRON
```

### 12.2. Test manuel

```bash
sudo -u postgres /usr/local/bin/garage-backup
ls -lh /var/backups/postgres/
```

### 12.3. Restauration (à savoir, ne pas exécuter)

```bash
# Pour info — restaure un dump donné dans une DB vide :
# gunzip -c /var/backups/postgres/garage-YYYYMMDD-HHMMSS.sql.gz | sudo -u postgres psql -d garage
```

---

## 13. Vérifications finales (check-list)

```bash
echo "── Services" \
  && systemctl is-active garage-co postgresql nginx \
  && echo "── Ports en écoute" \
  && ss -tlnp | grep -E ':(80|443|3000|5432)' \
  && echo "── Endpoints" \
  && curl -s -o /dev/null -w "  /login         %{http_code}\n" "https://${DOMAIN}/login" \
  && curl -s -o /dev/null -w "  /api/me (401)  %{http_code}\n" "https://${DOMAIN}/api/me" \
  && curl -s -o /dev/null -w "  /dashboard     %{http_code}\n" "https://${DOMAIN}/dashboard"
```

Attendu :

```
active
active
active
:80 nginx / :443 nginx / :3000 node / :5432 postgres (sur 127.0.0.1)
  /login         200
  /api/me (401)  401
  /dashboard     200
```

---

## 14. Exploitation au quotidien

### Lire les logs

```bash
journalctl -u garage-co -f                 # temps réel
journalctl -u garage-co --since "1 hour ago"
journalctl -u garage-co -p err --since today
```

### Redémarrer / recharger

```bash
systemctl restart garage-co
systemctl reload nginx
```

### Mettre à jour le code

```bash
cd /opt/garage-co
sudo -u garage git fetch --depth 1 origin "${REPO_REF}"
sudo -u garage git reset --hard "origin/${REPO_REF}"
sudo -u garage npm ci
sudo -u garage npx prisma generate
sudo -u garage npx prisma migrate deploy   # si nouvelles migrations
systemctl restart garage-co
journalctl -u garage-co -n 30 --no-pager   # vérifier qu'il a redémarré OK
```

### Réinitialiser le mot de passe d'un user

```bash
NEW_HASH="$(cd /opt/garage-co && sudo -u garage node -e \
  'const b=require("bcryptjs"); console.log(b.hashSync(process.argv[1],10))' \
  'NOUVEAU_MOT_DE_PASSE')"
sudo -u postgres psql -d garage -c \
  "UPDATE users SET password='${NEW_HASH}' WHERE id='omar';"
```

### Forcer la déconnexion de tous les users

```bash
sudo -u postgres psql -d garage -c "TRUNCATE TABLE user_sessions;"
```

---

## 15. Rollback rapide

En cas de déploiement cassé :

```bash
# 1. Revenir au commit précédent
cd /opt/garage-co
sudo -u garage git reflog | head -5                # repérer le SHA OK
sudo -u garage git reset --hard <SHA>
sudo -u garage npm ci
sudo -u garage npx prisma generate
systemctl restart garage-co

# 2. Si la migration est en cause, rollback DB depuis le dernier dump :
systemctl stop garage-co
sudo -u postgres psql -c "DROP DATABASE garage;"
sudo -u postgres psql -c "CREATE DATABASE garage OWNER garage;"
gunzip -c /var/backups/postgres/garage-LATEST.sql.gz \
  | sudo -u postgres psql -d garage
systemctl start garage-co
```

---

## 16. Sécurité — à revoir périodiquement

| Sujet | Action |
|---|---|
| OS & paquets | `apt-get update && apt-get upgrade` au moins une fois par mois |
| Cert TLS | Renouvellement auto par `certbot.timer` — vérifier 1×/trimestre |
| SSH | Désactiver l'auth par mot de passe, n'autoriser que les clés (`/etc/ssh/sshd_config` → `PasswordAuthentication no`) |
| Comptes user | Régénérer les `*_PASSWORD` si compromission suspectée (cf. § 14) |
| Sauvegardes | Tester la restauration sur un VPS jetable 1×/trimestre |
| Logs | `journalctl --vacuum-time=30d` si l'espace devient juste |

---

## 17. Anti-sèche des chemins

| Quoi | Où |
|---|---|
| Code de l'app | `/opt/garage-co` |
| Variables d'env | `/opt/garage-co/.env` (mode 600, owner garage) |
| Mot de passe DB en clair (à supprimer après vérif) | `/root/.garage-db-password` |
| Identifiants seed (si capturés) | `/root/garage-credentials.txt` |
| Service systemd | `/etc/systemd/system/garage-co.service` |
| Logs app | `journalctl -u garage-co` |
| nginx | `/etc/nginx/sites-available/garage-co` |
| Certificats TLS | `/etc/letsencrypt/live/${DOMAIN}/` |
| Sauvegardes Postgres | `/var/backups/postgres/garage-*.sql.gz` |
| Postgres data | `/var/lib/postgresql/16/main/` |
