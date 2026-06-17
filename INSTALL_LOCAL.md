# 💻 Installation locale — Hoops Dynasty Manager

Ce guide explique comment installer le jeu sur ta propre machine pour jouer en solo ou partager avec des amis sur ton réseau.

---

## 📋 Prérequis

Avant de commencer, installe ces 3 outils :

### 1. Bun (runtime JavaScript ultra-rapide)

**macOS / Linux :**
```bash
curl -fsSL https://bun.sh/install | bash
```

**Windows :**
```powershell
powershell -c "irm bun.sh/install.ps1|iex"
```

Vérifie : `bun --version` doit afficher `1.x.x`

### 2. Node.js 18+ (pour Bubblewrap/TWA si tu veux l'app Android)

Télécharge depuis https://nodejs.org/ (version LTS)

### 3. Git

Télécharge depuis https://git-scm.com/downloads

---

## 🚀 Installation en 5 étapes

### Étape 1 : Télécharger le code

Si tu as le code dans un repo GitHub :
```bash
git clone https://github.com/<ton-username>/hoops-dynasty.git
cd hoops-dynasty
```

Sinon, télécharge le ZIP du projet et décompresse-le, puis :
```bash
cd hoops-dynasty
```

### Étape 2 : Installer les dépendances

```bash
bun install
```

Ça prend 1-2 minutes la première fois.

### Étape 3 : Configurer la base de données

Crée un fichier `.env` à la racine avec :
```
DATABASE_URL="file:./db/custom.db"
```

Puis initialise la DB :
```bash
bun run db:push
```

### Étape 4 : Remplir la base avec les équipes et joueurs

```bash
bun run scripts/seed.ts
```

Tu dois voir défiler les 30 équipes :
```
✓ BOS - Boston Shamrocks (13 players)
✓ BKN - Brooklyn Bridge (13 players)
...
✅ Seeding complete! 30 teams, 390 players.
```

### Étape 5 : Lancer le serveur

```bash
bun run dev
```

Ouvre **http://localhost:3000** dans ton navigateur. Le jeu s'affiche ! 🎉

---

## 🌐 Jouer avec des amis sur le même WiFi

### 1. Trouve ton IP locale

**macOS** : `ipconfig getifaddr en0`
**Linux** : `hostname -I`
**Windows** : `ipconfig` → cherche "IPv4 Address"

Exemple : `192.168.1.42`

### 2. Lance le serveur sur le réseau

```bash
HOST=0.0.0.0 bun run dev
```

La console affiche :
```
- Local:    http://localhost:3000
- Network:  http://192.168.1.42:3000  ← partage cette URL
```

### 3. Partage l'URL

Envoie `http://192.168.1.42:3000` à tes amis (sur le même WiFi). Ils l'ouvrent dans leur navigateur.

---

## 🌍 Jouer avec des amis à distance (pas même WiFi)

### Avec Cloudflare Tunnel (gratuit, le plus simple)

1. Installe cloudflared :
   - macOS : `brew install cloudflared`
   - Linux : https://github.com/cloudflare/cloudflared/releases
   - Windows : télécharge l'exe sur le même GitHub

2. Lance le tunnel :
```bash
cloudflared tunnel --url http://localhost:3000
```

3. Tu obtiens une URL comme :
```
https://random-words-1234.trycloudflare.com
```

4. Partage cette URL avec tes amis, peu importe où ils sont dans le monde.

**Note** : l'URL change à chaque redémarrage. Pour une URL fixe, crée un compte Cloudflare et un named tunnel (gratuit).

---

## 🔄 Reset du jeu

Si tu veux repartir de zéro (nouvelle dynastie) :

```bash
bun run scripts/seed.ts
```

Toutes les saisons, stats, awards sont effacés. Tu repars avec les 30 équipes et 390 joueurs initiaux.

---

## 📱 Installer comme app sur ton téléphone (PWA)

Une fois le serveur lancé, tu peux "installer" le jeu comme une vraie app sur ton téléphone :

### Sur Android (Chrome)
1. Ouvre l'URL dans Chrome
2. Menu (3 points) → **"Add to Home screen"** ou **"Install app"**
3. L'app apparaît dans ton launcher

### Sur iPhone (Safari)
1. Ouvre l'URL dans Safari
2. Bouton Partage → **"Sur l'écran d'accueil"**
3. L'icône apparaît sur ton écran d'accueil

L'app se lancera en plein écran, sans la barre du navigateur.

---

## ❓ Problèmes fréquents

### "bun: command not found"
Relance ton terminal après l'installation de Bun, ou exécute :
```bash
source ~/.bashrc  # Linux
source ~/.zshrc   # macOS
```

### "Port 3000 already in use"
Un autre process utilise le port. Tue-le :
```bash
# Linux/macOS
lsof -ti:3000 | xargs kill -9

# Ou change de port
PORT=3001 bun run dev
```

### "Database connection error"
Vérifie que `.env` contient bien :
```
DATABASE_URL="file:./db/custom.db"
```

Puis :
```bash
bun run db:push
bun run scripts/seed.ts
```

### "Mon ami ne peut pas accéder à mon IP"
- Vérifie que tu as lancé avec `HOST=0.0.0.0`
- Vérifie que vous êtes sur le **même WiFi**
- Sur macOS : va dans "Réglages système → Réseau → Pare-feu" et désactive-le temporairement
- Sur Windows : autorise Node.js dans le pare-feu Windows quand il te le demande

---

## 🆘 Besoin d'aide ?

Si tu bloques, dis-moi :
- Quelle étape pose problème
- Le message d'erreur exact
- Ton système d'exploitation (macOS / Windows / Linux)

Je t'aiderai à débloquer.
