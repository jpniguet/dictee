# Pseudonymiseur de dossiers

Une page unique, `pseudonymiseur.html`, qui remplace les données identifiantes d'un dossier par des balises, puis les remet dans le courrier rédigé par Claude. Elle s'ouvre par un double-clic, fonctionne hors connexion et ne peut contacter aucun serveur.

## Mise en place

1. Enregistrer `pseudonymiseur.html` sur l'ordinateur et l'ouvrir dans Chrome, Edge ou Firefox récents.
2. Dans Claude, créer un projet et coller le contenu de `instructions-projet-claude.md` dans ses instructions. Remplacer la dernière rubrique par vos habitudes.

## Pour chaque patient

1. **Notes** : coller les notes, cliquer sur « Pseudonymiser ». Rien d'autre à saisir.
2. **Contrôle** : vérifier l'encadré « Patient repéré » (nom, naissance, dates du séjour) et le corriger au besoin, traiter les mots en attente, relire, puis « Copier pour Claude ».
3. Coller dans une nouvelle conversation du projet, puis copier la réponse.
4. **Courrier** : coller la réponse. Les vraies données reviennent, et la page signale les balises inconnues, les nombres absents des notes et les passages à compléter.

Le dossier disparaît à la fermeture de l'onglet. « Enregistrer le dossier » le garde dans un fichier, qui contient les vraies identités.

## Limites

- Le repérage est automatique mais pas infaillible : la relecture avant copie reste nécessaire.
- Le patient est déduit du contexte. S'il est confondu avec un proche, les deux restent masqués, mais les balises sont inversées : corriger l'encadré « Patient repéré ».
- Un texte sans nom peut encore désigner quelqu'un par son histoire (métier rare, événement local).
- La page accepte du texte collé, pas de PDF ni de document scanné.

## Pour modifier la page

`src/moteur.js` contient le repérage et la réattribution, `src/interface.js` l'interface, `src/page.html` la structure. Après une modification :

    node courrier/src/construire.mjs
    node --test courrier/tests/moteur.test.mjs
    node courrier/tests/evaluation.mjs

Les listes de mots (`src/lexiques.b64`) se régénèrent avec `src/construire-lexiques.py`. Leurs sources et licences sont dans `src/LICENCES.txt`. Ne jamais déposer de dossier réel dans ce dépôt, qui est public.
