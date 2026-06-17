# 🚀 Hoops Dynasty Manager — Guide de publication Google Play Store

Ce guide te walks through tout le process de publication, étape par étape. Le jeu a été préparé : noms modifiés (plus de marques NBA/2K), manifest PWA, icônes générées.

---

## 📋 Checklist des comptes nécessaires

Avant de commencer, crée ces comptes (tous gratuits sauf Play Store) :

| Service | Coût | URL |
|---------|------|-----|
| Vercel | Gratuit | https://vercel.com/signup |
| Turso (DB) | Gratuit | https://turso.tech/signup |
| GitHub | Gratuit | https://github.com/signup |
| Google Play Console | **$25 (une fois)** | https://play.google.com/console/signup |

---

## 🗂️ Étape 1 : Pousser le code sur GitHub

```bash
# Dans /home/z/my-project
git init
git add .
git commit -m "Hoops Dynasty Manager - initial release"

# Sur GitHub, crée un repo "hoops-dynasty" (privé ou public)
git remote add origin https://github.com/<ton-username>/hoops-dynasty.git
git branch -M main
git push -u origin main
```

---

## 🗄️ Étape 2 : Créer la base de données Turso

Turso est du SQLite hébergé avec un free tier généreux (500 DBs, 9GB).

```bash
# Installe Turso CLI
curl -sSfL https://get.tur.so/install.sh | bash

# Connecte ton compte
turso auth login

# Crée la DB
turso db create hoops-dynasty

# Récupère l'URL de connexion
turso db show hoops-dynasty --url
# → libsql://hoops-dynasty-<ton-username>.turso.io

# Crée un token d'accès
turso db tokens create hoops-dynasty
# → eyJhbGciOi... (long string)
```

**Note ces 2 valeurs** : l'URL et le token. On en aura besoin pour Vercel.

---

## ☁️ Étape 3 : Déployer sur Vercel

### 3a. Connecter le repo

1. Va sur https://vercel.com/new
2. Importe ton repo `hoops-dynasty`
3. Framework preset : **Next.js** (auto-détecté)
4. **NE clique pas sur Deploy encore** — il faut configurer les vars d'env

### 3b. Configurer les variables d'environnement

Dans "Environment Variables", ajoute :

| Name | Value |
|------|-------|
| `DATABASE_URL` | `libsql://hoops-dynasty-<ton-username>.turso.io` |
| `DATABASE_AUTH_TOKEN` | `eyJhbGciOi...` (ton token Turso) |

### 3c. Modifier le schéma Prisma pour Turso

Avant de déployer, modifie `prisma/schema.prisma` :

```prisma
datasource db {
  provider = "sqlite"
  url      = env("DATABASE_URL")
}
```

Ça reste sur `sqlite` car Turso est compatible. Pas besoin de changer le provider.

### 3d. Déployer

Clique sur **Deploy**. Le build prend ~2 min.

### 3e. Initialiser la DB en production

Une fois déployé, ta DB Turso est vide. Initialise-la via un script local :

```bash
# En local, change temporairement .env vers la DB Turso
export DATABASE_URL="libsql://hoops-dynasty-<ton-username>.turso.io"
export DATABASE_AUTH_TOKEN="<ton-token>"

# Pousse le schéma
bunx prisma db push

# Seed les données
bun run scripts/seed.ts
```

### 3f. Teste la prod

Va sur `https://hoops-dynasty.vercel.app` (l'URL que Vercel t'a donnée). Tu dois voir l'écran "Choose your franchise".

**Note cette URL** : on en a besoin pour la TWA.

---

## 📱 Étape 4 : Créer l'app Android (TWA)

### 4a. Installer Bubblewrap CLI

```bash
npm install -g @bubblewrap/cli
```

### 4b. Initialiser le projet TWA

```bash
mkdir ~/hoops-dynasty-twa
cd ~/hoops-dynasty-twa

bubblewrap init --manifest https://hoops-dynasty.vercel.app/manifest.json
```

Bubblewrap va te poser des questions :

| Question | Réponse |
|----------|---------|
| App name | Hoops Dynasty Manager |
| App short name | Hoops Dynasty |
| App launcher name | Hoops Dynasty |
| Package name | com.tonname.hoopsdynasty |
| Display mode | standalone |
| Orientation | portrait |
| Status bar color | #0a0a0a |
| Theme color | #0a0a0a |
| Navigation color | #0a0a0a |
| Navigation divider color | #0a0a0a |
| Icon background color | #f97316 |
| Signing key | Generate new (laisse par défaut) |

### 4c. Builder l'APK/AAB

```bash
bubblewrap build
```

Le build prend ~5 min. À la fin, tu obtiens :
- `app-release-signed.apk` — pour test direct sur ton téléphone
- `app-release-bundle.aab` — **c'est ce fichier qu'on uploade sur Play Store**

### 4d. Tester l'APK sur ton téléphone

```bash
# Transfère l'APK sur ton Android (USB, Drive, etc.)
adb install app-release-signed.apk
# Ou transfère le fichier et installe-le manuellement
```

Ouvre l'app "Hoops Dynasty" sur ton téléphone. Elle doit s'ouvrir en plein écran comme une vraie app native.

---

## 🏪 Étape 5 : Publier sur Google Play Store

### 5a. Créer l'app dans Play Console

1. Va sur https://play.google.com/console
2. Paye les **$25** (frais uniques)
3. Clique **"Create app"**
4. Remplis :
   - **App name** : Hoops Dynasty Manager
   - **Default language** : English (US) ou French
   - **App type** : App
   - **Pricing** : Free
5. Accepte les déclarations et clique **Create app**

### 5b. Configurer le contenu de l'app

Dans le menu latéral, complète ces sections obligatoires :

**App content** (Dashboard → "App content") :
- Privacy policy URL : tu dois héberger une page de privacy policy (utilise https://privacypolicies.com pour générer gratuitement)
- App access : "All functionality is available without restrictions"
- Ads : "No, my app does not contain ads"
- Content rating : remplis le questionnaire (réponds "No" à tout pour un jeu de basket sans contenu sensible) → tu auras un rating "Everyone"
- Target audience : 13+ ou 18+
- Data safety : remplis en indiquant que l'app ne collecte pas de données personnelles (c'est le cas)
- Government apps : "No"
- Financial features : "No"

### 5c. Configurer le store listing

**Main store listing** (Grow → Store presence → Main store listing) :
- **App name** : Hoops Dynasty Manager
- **Short description** : "Build your basketball dynasty. Trades, draft, playoffs across 30 teams."
- **Full description** : copie-colle le contenu de `PLAY_STORE_DESCRIPTION.md`
- **App icon** : upload `public/icon-512.png`
- **Feature graphic** : crée une image 1024x500 (utilise Canva, mets le logo + "Hoops Dynasty Manager")
- **Phone screenshots** : prends 3-8 screenshots de l'app (sur le téléphone ou via l'APK)

### 5d. Uploader l'AAB

**Production** (Releases → Production) :
1. Clique **Create new release**
2. Upload le fichier `app-release-bundle.aab` généré par Bubblewrap
3. **Release name** : `1.0.0`
4. **Release notes** : "Initial release of Hoops Dynasty Manager"
5. Clique **Save** puis **Review release** puis **Start rollout to Production**

### 5e. Attendre la review

Google review les nouvelles apps en **1-7 jours** en moyenne. Tu recevras un email quand elle sera approuvée (ou refusée avec raisons).

---

## ⚠️ Risques de refus et comment les éviter

| Risque | Solution |
|--------|----------|
| Noms d'équipes/joueurs | ✅ Déjà traité (noms modifiés) |
| Privacy policy manquante | Crée-en une avec privacypolicies.com |
| Screenshot de mauvaise qualité | Utilise des screenshots réels, pas de mockups |
| App qui crash | Teste bien l'APK sur ton tel avant de soumettre |
| Description trompeuse | Évite "NBA", "2K", "official", "real players" dans la description |
| Target audience incorrect | Si tu mets "Under 13", il faudra du contenu adapté. Reste sur 13+ |

---

## 🔄 Mises à jour après publication

Pour publier une update :
1. Modifie le code en local
2. `git push` (Vercel redéploie automatiquement)
3. Si tu changes le manifest, regénère la TWA : `bubblewrap update` puis `bubblewrap build`
4. Upload le nouveau `.aab` sur Play Console comme nouvelle release

**Important** : ne change PAS le package name (`com.tonname.hoopsdynasty`) ou les update cela créera une nouvelle app au lieu d'une update.

---

## 📊 Coûts récurrents

- Vercel : **Gratuit** (jusqu'à 100GB bandwidth/mois — largement assez)
- Turso : **Gratuit** (jusqu'à 9GB, 1 billion reads/mois)
- Play Store : **$25 une fois** (pas de renouvellement)
- Total : **$25 pour toujours** 🎉

---

## 🆘 Troubleshooting

**"App not loading on Vercel"** : vérifie que DATABASE_URL et DATABASE_AUTH_TOKEN sont bien set dans Vercel

**"Bubblewrap build failed"** : assure-toi d'avoir Java JDK 17+ installé (`java -version`)

**"Play Store rejected: IP violation"** : vérifie que tu n'as plus de "NBA", "Celtics", "LeBron" etc. dans le code. Lance : `grep -r "NBA\|Celtics\|LeBron" src/` pour vérifier

**"APK crashes on Android"** : ouvre Chrome sur Android, va sur l'URL Vercel, vérifie que le site marche. Si oui, le problème vient de la TWA — essaye `bubblewrap update` puis rebuild

---

## 📞 Besoin d'aide ?

Si tu bloques sur une étape, dis-moi laquelle exactement avec :
- Le message d'erreur complet
- La commande que tu as tapée
- L'étape du guide où tu es

Bon déploiement ! 🏀
