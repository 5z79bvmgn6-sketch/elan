# Élan

Carnet personnel de force, de repas et de récupération. Application web installable (PWA), pensée pour iPhone, utilisable hors connexion. Les données restent sur l'appareil.

## Lancer
    npm start            # sert le dossier en local
    npm test             # calculs
    npm run test:e2e     # parcours complet dans un iPhone émulé (Playwright)
    node outils/version.mjs   # à lancer après toute modification : régénère sw.js

Aucune compilation : ce sont des fichiers statiques, à héberger tels quels en HTTPS.

## Organisation
- `calc.js`, `metier.js`, `store.js` : calculs, règles d'entraînement, stockage (IndexedDB).
- `vues/` : écrans, dont `parcours.js` (une question par écran, molette et cadran). `data/` : exercices, machines, programmes, clubs, table CIQUAL.
- `aliments.js` : CIQUAL, Open Food Facts, scanner, photo. `sante.js` : import Apple Santé.
- `outils/ciqual.py` : régénère `data/ciqual.json` depuis la table officielle.

## Limites assumées
- Une app web n'a pas accès à HealthKit ni à l'Apple Watch. Les pas, le poids et le sommeil s'importent par l'archive de l'app Santé ou par un Raccourci. La lecture automatique et la montre demandent une app native (Swift, compte développeur Apple).
- Vibrations : selon la version d'iOS. Minuteur : pas d'alerte quand l'écran est verrouillé.
- Pas de synchronisation entre appareils : sauvegarde et restauration par fichier.
- Machines : seuls les modèles vérifiés chez les fabricants sont listés. Aucun équipement n'est attribué à un club.
- Photo d'un repas : facultative, avec la clé d'API Anthropic de l'utilisateur.

Licences et sources : voir `LICENCES.md`.
