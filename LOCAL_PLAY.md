# 🏀 Hoops Dynasty Manager — Guide de jeu en local avec amis

Ce guide explique comment jouer à plusieurs sur le même réseau WiFi.

---

## 📋 Prérequis

- Le serveur tourne déjà sur `http://localhost:3000`
- Toi et tes amis êtes connectés au **même WiFi** (box internet, hotspot téléphone, etc.)
- Tu connais l'adresse IP locale de ta machine

---

## 🔍 Étape 1 : Trouver ton adresse IP locale

### Sur macOS
```bash
ipconfig getifaddr en0
# ou
ipconfig getifaddr en1
```
Ça donne quelque chose comme `192.168.1.42`

### Sur Windows
```bash
ipconfig
```
Cherche la ligne "IPv4 Address" → ex: `192.168.1.42`

### Sur Linux
```bash
hostname -I
# ou
ip addr show | grep "inet "
```

**Note cette adresse IP** — on va en avoir besoin.

---

## 🌐 Étape 2 : Lancer le serveur sur le réseau local

Le serveur Next.js par défaut n'écoute que `localhost`. Il faut le lancer pour qu'il écoute sur toutes les interfaces :

### Méthode A : Avec la variable HOST

```bash
# Dans /home/z/my-project (ou là où est ton code)
HOST=0.0.0.0 bun run dev
```

### Méthode B : En modifiant package.json (recommandé si tu veux que ça reste)

Change la ligne `"dev": "next dev -p 3000 ..."` en :
```json
"dev": "next dev -H 0.0.0.0 -p 3000 ..."
```

Puis lance normalement :
```bash
bun run dev
```

Tu verras dans la console :
```
- Local:        http://localhost:3000
- Network:      http://192.168.1.42:3000   ← C'EST CE LIEN À PARTAGER
```

---

## 📱 Étape 3 : Partager avec tes amis

Envoie à tes amis l'URL : **http://TON_IP:3000** (ex: `http://192.168.1.42:3000`)

Ils l'ouvrent dans leur navigateur (Chrome, Safari, etc.) sur :
- Leur ordinateur
- Leur téléphone
- Leur tablette

L'app s'affiche comme une vraie app web. Ils peuvent :
1. Choisir leur équipe
2. Démarrer leur dynastie
3. Simuler des matchs

---

## ⚠️ Important : base de données partagée

**Le jeu ne supporte qu'une seule dynastie active à la fois.** Si un ami démarre une dynastie, ça écrasera la tienne.

### Solution pour jouer chacun de son côté

**Option A : À tour de rôle**
- Un ami choisit son équipe et joue quelques matchs
- Quand il a fini, il dit "j'ai fini"
- Tu relances le seed : `bun run scripts/seed.ts`
- L'ami suivant choisit son équipe

**Option B : Chacun sa propre instance (avancé)**
Si vous voulez jouer simultanément, chaque joueur doit avoir sa propre copie du code sur sa machine. Voir `INSTALL_LOCAL.md` pour les instructions d'installation.

---

## 🌍 Option 3 : Jouer avec des amis à distance (pas même WiFi)

Si tes amis ne sont pas chez toi, tu peux exposer ton serveur local sur internet avec un tunnel.

### Avec Cloudflare Tunnel (gratuit, recommandé)

```bash
# Installe cloudflared
# macOS: brew install cloudflared
# Linux: voir https://github.com/cloudflare/cloudflared/releases

# Lance un tunnel vers ton serveur local
cloudflared tunnel --url http://localhost:3000
```

Tu obtiens une URL publique comme :
```
https://random-words-1234.trycloudflare.com
```

Partage cette URL avec tes amis — ils peuvent y jouer depuis n'importe où dans le monde, sur n'importe quel appareil.

**Avantages** :
- Gratuit
- Aucun compte requis
- URL temporaire (change à chaque redémarrage)
- Fonctionne avec n'importe quel firewall/box

### Avec ngrok (alternative)

```bash
# Installe ngrok: https://ngrok.com/download
ngrok http 3000
```

Donne une URL du type `https://abc123.ngrok.io`

---

## 🔄 Reset entre deux parties

Si tu veux repartir de zéro (nouvelle dynastie, effacer l'historique) :

```bash
cd /home/z/my-project
bun run scripts/seed.ts
```

Toutes les dynasties, stats, awards sont effacées. Tu repars avec les 30 équipes et 390 joueurs initiaux.

---

## 📊 Récap des URLs selon ta situation

| Situation | URL à partager |
|-----------|----------------|
| Toi seul | http://localhost:3000 |
| Amis sur même WiFi | http://TON_IP_LOCALE:3000 |
| Amis à distance | https://xxx.trycloudflare.com (via cloudflared) |

---

## 🆘 Problèmes fréquents

**"Mon ami ne peut pas accéder à mon IP locale"**
- Vérifie que tu as bien lancé avec `HOST=0.0.0.0`
- Vérifie que vous êtes sur le même WiFi (pas sur data mobile)
- Désactive temporairement le firewall de ton ordi pour tester

**"L'URL cloudflared ne marche plus"**
- Les URLs trycloudflare sont temporaires. Relance `cloudflared tunnel --url http://localhost:3000` pour en avoir une nouvelle.

**"Deux amis veulent jouer en même temps"**
- Pas possible avec une seule instance (DB partagée)
- Soit ils jouent à tour de rôle + reset entre chaque
- Soit chacun installe le code sur sa machine (voir INSTALL_LOCAL.md)

---

Bon jeu ! 🏀
