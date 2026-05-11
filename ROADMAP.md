# Garage Co. — Audit & Roadmap

> Audit complet du statut statique/dynamique du projet et liste des tâches à réaliser.

---

## 🔴 CRITIQUE — Système d'authentification (NON COMMENCÉ)

Le système d'authentification est **totalement absent**.

| Élément | Statut |
|---------|--------|
| Page de connexion (login) | ❌ Absente |
| Gestion de session / JWT / cookies | ❌ Absente |
| Middleware d'authentification côté serveur | ❌ Absent |
| Protection des routes API | ❌ Absente |
| Déconnexion (logout) | ❌ Absente |
| Gestion des rôles et droits | ❌ Absente |
| Mot de passe oublié | ❌ Absent |

**Point critique :** dans `server/routes.ts` (ligne 15), l'utilisateur courant est codé en dur :
```typescript
const ME_ID = "omar";
```
Toutes les pages appellent `/api/me` qui retourne toujours Omar.

---

## 🟠 DONNÉES STATIQUES EN DUR DANS LES PAGES JSX

### Dashboard.jsx
- [ ] Ligne 132 : `"6 derniers mois"` — devrait être calculé depuis `window.MONTHLY.length`

### Projects.jsx
- [ ] Ligne 29 : `sub="3 véhicules"` — hardcodé, devrait être `window.PROJECTS.length`
- [ ] Ligne 31 : `sub="6 tâches"` — hardcodé, devrait compter les tâches non faites
- [ ] Lignes 36-39 : Compteurs des onglets statiques (`Tous 3`, `En réparation 1`, `Prêtes à vendre 1`, `En vente 1`)

### ProjectDetail.jsx
- [ ] Lignes 10-11 : Dates statiques dans la timeline :
  - `"9 avr 2026"` et `"10 avr 2026"`
- [ ] Lignes 143-146 : Labels des photos statiques :
  ```jsx
  ["avant aile", "avant intérieur", "après aile", "après détailing"]
  ```

### Propositions.jsx
- [ ] Lignes 31-42 : Compteurs d'onglets statiques :
  - `À voter 3`, `Validées 1`, `Refusées 8`, `Toutes 12`

### PropositionDetail.jsx
- [ ] Lignes 69-71 : **Commentaires entièrement statiques** (3 messages en dur)
- [ ] Ligne 141 : Budget input statique : `defaultValue="600"`
- [ ] Lignes 157-164 : **Simulation de rentabilité entièrement statique**
  - `Réparations estimées = -450 €`, `Frais annexes = -80 €`, `Marge projetée = +1 670 €`

### Sales.jsx
- [ ] Ligne 57 : Astuce avec pourcentages statiques (`+41 %`, `23 jours`, `+30 %`)
- [ ] Ligne 93 : Sparkline d'activité avec données statiques :
  ```jsx
  <Spark data={[12, 28, 35, 22, 41, 38, 52]} />
  ```

### History.jsx
- [ ] Ligne 32 : Delta statique : `delta="+ 23 % vs 2025"`
- [ ] Ligne 33 : Durée moyenne statique : `value="24 j"`
- [ ] Lignes 23-25 : Filtres d'années en dur (2026, 2025, Tout)
- [ ] Ligne 78 : **Couleurs des associés hardcodées** :
  ```jsx
  { omar: "oklch(0.55 0.13 30)", ilyece: "oklch(0.55 0.13 240)", youssef: "oklch(0.55 0.13 150)" }
  ```

### Profile.jsx
- [ ] Ligne 34 : Date d'adhésion statique : `membre depuis janvier 2026`
- [ ] Ligne 38 : Nombre d'affaires statique : `après 4 affaires`
- [ ] Ligne 46 : Ratio moyen statique : `value="32.4 %"`
- [ ] Lignes 82-84 : Historique de votes statique (Partant 14, Refusé 22, Taux d'accord 73 %)
- [ ] Lignes 91-93 : Préférences utilisateur statiques (Notifications, Rappel, Email)

### components.jsx
- [ ] Ligne 50 : Nombre d'associés statique dans la sidebar : `"3 associés"`

---

## 🟡 FEATURES NON IMPLÉMENTÉES (toutes affichent "arrive bientôt")

### Propositions
- [ ] Créer une nouvelle annonce
- [ ] Importer une URL Leboncoin
- [ ] Filtres sur les propositions
- [ ] Voter (Je suis partant / Pas pour moi)
- [ ] Définir son budget de vote
- [ ] Rejeter une annonce
- [ ] Valider un achat
- [ ] Envoyer un message dans la discussion
- [ ] Charger les vrais commentaires depuis l'API

### Projets
- [ ] Trier les projets
- [ ] Filtres sur les projets
- [ ] Ajouter une dépense
- [ ] Marquer une dépense comme faite / non faite
- [ ] Mettre à jour le statut (Mettre en vente / Marquer vendu)
- [ ] Modifier le prix de revente visé

### Mises en vente (Sales)
- [ ] Publier une annonce
- [ ] Marquer comme vendu (clôture avec prix de vente réel)
- [ ] Modifier une annonce

### Historique
- [ ] Filtrer par année
- [ ] Trier par différents critères
- [ ] Filtres avancés
- [ ] Voir le détail d'une affaire soldée

### Global
- [ ] Recherche globale (`⌘ K`)
- [ ] Système de notifications
- [ ] Paramètres de profil
- [ ] Upload de photos (avant/après, annonces)

---

## 🔵 BACKEND — Routes API manquantes (toutes les mutations)

Actuellement le backend ne fait que de la **lecture** (GET). Toutes les routes de mutation sont absentes :

| Route | Méthode | Description |
|-------|---------|-------------|
| `/api/auth/login` | POST | Connexion |
| `/api/auth/logout` | POST | Déconnexion |
| `/api/auth/me` | GET | Identité actuelle (remplace le `ME_ID` en dur) |
| `/api/propositions` | POST | Créer une proposition |
| `/api/propositions/:id/vote` | POST/PATCH | Voter sur une proposition |
| `/api/propositions/:id/comments` | POST | Ajouter un commentaire |
| `/api/projects` | POST | Créer un projet (achat validé) |
| `/api/projects/:id/expenses` | POST | Ajouter une dépense |
| `/api/projects/:id/expenses/:expId` | PATCH | Modifier une dépense (faite/pas faite) |
| `/api/projects/:id` | PATCH | Mettre à jour un projet (statut, prix...) |
| `/api/projects/:id/sell` | POST | Clôturer une vente |
| `/api/users/:id` | PATCH | Modifier son profil |
| `/api/upload` | POST | Upload de photos |

---

## 🟣 AMÉLIORATIONS TECHNIQUES RECOMMANDÉES

- [ ] **Build/bundler** : Le projet utilise Babel standalone en production (`babel.min.js` chargé dans le navigateur). Prévoir un build Vite/Webpack pour précompiler les JSX.
- [ ] **React state management** : Toutes les données sont sur `window.X`. Pas de React Context ni de hooks personnalisés.
- [ ] **Cache invalidation** : `api.js` garde les promesses en cache indéfiniment. Pas de rafraîchissement après une mutation.
- [ ] **Gestion d'erreurs réseau** : Seul le chargement initial est géré. Les navigations ultérieures ne gèrent pas les erreurs API.
- [ ] **Pagination** : Aucune pagination sur les listes (propositions, projets, historique).
- [ ] **Couleurs utilisateurs** : Les couleurs des avatars/barres sont hardcodées par `u.id`. Ajouter un champ `color` dans la table `User`.
- [ ] **Données de simulation** : La simulation de rentabilité devrait être calculée côté serveur ou depuis des estimations stockées.

---

## 📋 RÉCAPITULATIF PAR PRIORITÉ

### P0 — Bloquant / Fondation
1. **Système d'authentification complet** (login, logout, sessions, middleware)
2. **Routes POST/PATCH/DELETE** sur le backend pour toutes les mutations
3. **Connecter les formulaires/front** aux nouvelles routes API (création, vote, dépenses, vente)

### P1 — Données statiques à rendre dynamiques
4. Compteurs d'onglets (`Projects`, `Propositions`)
5. Commentaires réels (`PropositionDetail`)
6. Simulation de rentabilité dynamique
7. Stats du profil utilisateur (votes, ratio, préférences)
8. Couleurs des utilisateurs depuis la BDD
9. Timeline avec vraies dates

### P2 — Features UX
10. Recherche globale
11. Filtres et tris fonctionnels
12. Upload de photos
13. Notifications
14. Import Leboncoin

### P3 — Technique
15. Build/bundler (Vite recommandé)
16. Tests
17. Pagination et perf
