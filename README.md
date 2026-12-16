# Perso politique

Comparateur local / déployable : vous décrivez votre situation, l’outil compare ce que chaque parti prévoit pour vous — salaire, retraite, durée de travail, fiscalité estimée, Sécu, services publics, mobilité — plus une sélection de **votes passés**.

## Lancer

```bash
npm install
npm run dev
```

Build production :

```bash
npm run build
npm run preview
```

Déploiement statique : le dossier `dist/` peut être servi sur Netlify, Vercel, Cloudflare Pages, GitHub Pages, etc.

```bash
# exemple Vercel
npx vercel --prod
```

## Fonctionnalités

- Profil (genre, âge, études, métier, pénibilité, revenus, famille, **patrimoine**, **propriété**, petits-enfants)
- Colonnes **Aujourd’hui** + partis (5 par défaut, 8 via le bouton)
- Cartes **vertes / rouges** par thème (dont **écologie**, **héritage**, **géopolitique**)
- **Fiscalité** estimée + **transmission / succession**
- Si enfants/petits-enfants : projection **monde climatique & géopolitique** (+°C, conflits)
- **Votes** (retraites, ISF, **femmes**, **écologie/ZFE**…)
- **Indice** d’alignement (heuristique, pas un conseil de vote) + **URL partageable**
- Bloc **méthode / périmètre / limites** (transparent sur le score, le fiscal, le climat, les votes)

Partis : LFI, PS/PP, Ensemble, LR, RN, PCF, Écologistes, Horizons.

## Données

| Fichier | Rôle |
| --- | --- |
| `src/data/parties.json` | Partis / couleurs |
| `src/data/baseline.json` | Droit actuel + panier soins |
| `src/data/professions.json` | Métiers + pénibilité |
| `src/data/programmes/*.json` | Mesures + stances |
| `src/data/fiscal.json` | Règles fiscales simplifiées |
| `src/data/votes.json` | Scrutins sélectionnés |

## Disclaimer

Outil citoyen indépendant, non affilié. Les montants et l’**indice** sont des estimations pédagogiques — pas un verdict ni une simulation officielle. Vérifiez les sources. Les votes ne couvrent pas tous les scrutins. Thèmes hors v1 (immigration, institutions, Europe large, etc.) : voir le panneau Méthode dans l’UI.
