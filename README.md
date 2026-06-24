# 🂠 Poker Planning

Application de **Planning Poker** collaborative, sans inscription, déployable sur Vercel en 5 minutes.

---

## Fonctionnalités

- ✅ **Aucun compte requis** — rejoignez via un lien ou un code
- ✅ **Cartes Fibonacci** standard : 0, 1, 2, 3, 5, 8, 13, 21, ?, ☕
- ✅ **Temps réel** via Pusher WebSockets
- ✅ **Rôle facilitateur** : révèle les votes, lance les tours, définit les sujets
- ✅ **Statistiques** : moyenne, valeur recommandée, distribution des votes
- ✅ **Sessions éphémères** : expirent après 24h
- ✅ **Responsive** : mobile & desktop

---

## Stack

| Couche | Techno |
|--------|--------|
| Framework | Next.js 14 (Pages Router) |
| Temps réel | Pusher (plan gratuit = 200k msg/jour, 100 connexions) |
| Hébergement | Vercel (plan gratuit) |
| Base de données | Aucune — état en mémoire serveur |

> **Note :** L'état en mémoire se réinitialise à chaque cold start serverless (après ~5 min d'inactivité). Pour des sessions critiques longues durée, remplacez `lib/store.ts` par Upstash Redis.

---

## Déploiement en 5 minutes

### 1. Créer un compte Pusher gratuit

1. Aller sur [pusher.com](https://pusher.com) → **Sign up** (gratuit)
2. **Create App** → choisir un nom, cluster `eu`, type `React`
3. Onglet **App Keys** → noter `app_id`, `key`, `secret`, `cluster`

### 2. Déployer sur Vercel

```bash
# Option A : CLI Vercel
npm i -g vercel
vercel  # suit le wizard, répond "Next.js" au framework

# Option B : GitHub
# Push ce repo sur GitHub, puis importer sur vercel.com
```

### 3. Configurer les variables d'environnement sur Vercel

Dans **Settings → Environment Variables**, ajouter :

| Nom | Valeur |
|-----|--------|
| `PUSHER_APP_ID` | (de Pusher App Keys) |
| `PUSHER_KEY` | (de Pusher App Keys) |
| `PUSHER_SECRET` | (de Pusher App Keys) |
| `PUSHER_CLUSTER` | `eu` (ou votre cluster) |
| `NEXT_PUBLIC_PUSHER_KEY` | (même valeur que `PUSHER_KEY`) |
| `NEXT_PUBLIC_PUSHER_CLUSTER` | `eu` |

Puis **Redeploy**.

---

## Développement local

```bash
cp .env.local.example .env.local
# Remplir les valeurs Pusher dans .env.local

npm install
npm run dev
# → http://localhost:3000
```

---

## Utilisation

### Facilitateur (host)

1. **Créer une session** → saisir un nom de session et votre prénom
2. **Partager le lien** (bouton 🔗) ou le code à 8 caractères
3. **Définir le sujet** de la story à estimer
4. Attendre que tous votent, puis **Révéler les votes**
5. Analyser les résultats, puis **Nouveau tour**

### Participant

1. Cliquer sur le lien partagé (ou aller sur l'app et entrer le code)
2. Saisir votre prénom → entrer dans la session
3. **Choisir une carte** — vous pouvez changer avant la révélation
4. Attendre que le facilitateur révèle

---

## Personnalisation

### Changer les cartes

Dans `lib/types.ts` :

```ts
export const FIBONACCI_CARDS = ['0', '1', '2', '3', '5', '8', '13', '21', '?', '☕'];
// → remplacer par T-shirt sizes, suite Fibonacci étendue, etc.
```

### Ajouter la persistance (Upstash Redis)

```bash
npm install @upstash/redis
```

Puis remplacer `lib/store.ts` par une implémentation Redis. Voir [Upstash docs](https://docs.upstash.com/redis).

---

## Licence

MIT
