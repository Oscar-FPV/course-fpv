# Course FPV

Application web pour préparer une course de drone FPV : programme de 24 semaines,
séances guidées, journal, chronos et progression. Elle s'installe sur l'écran
d'accueil du téléphone, s'ouvre aussi sur PC et fonctionne hors ligne.
Aucun serveur, aucune dépendance.

## Onglets

- **Aujourd'hui** : la séance du jour en détail, le guide pas à pas avec minuteur
  et compteurs, les quêtes du jour et le défi de la semaine.
- **Programme** : la carte des portes et le détail de chaque semaine. Chaque séance
  peut être déplacée, remplacée ou raccourcie depuis sa page.
- **Vol dehors en plus** : depuis Aujourd'hui ou Programme, un vol extérieur s'ajoute
  à n'importe quelle date sans modifier les séances prévues.
- **Progrès** : XP, rangs, badges, courbe des chronos, volume.
- **Journal** : toutes les séances, filtrables, modifiables, exportables en CSV.
- **Fiches** : figures et méthodes, avec schémas.
- **Matériel** : listes de départ, drones, batteries, réparations.
- **Jour J** : respiration guidée, rituel, résultats des manches.
- **Réglages** : date de course, affichage plein soleil, synchronisation, sauvegarde.

Une porte est franchie avec 4 jours d'entraînement dans la semaine.

## Mise en ligne

Dans le dépôt GitHub : **Settings → Pages → Deploy from a branch**, branche `main`,
dossier `/ (root)`. L'adresse est `https://<compte>.github.io/<dépôt>/`.
Avec un compte GitHub gratuit, Pages demande un dépôt public. Les données
d'entraînement ne sont jamais dans le dépôt.

Sur iPhone : ouvrir l'adresse dans Safari, puis Partager → Sur l'écran d'accueil.
Sur Android ou PC : menu du navigateur → Installer l'application.

## Synchronisation

Optionnelle. Elle passe par un gist secret du compte GitHub (`fpv-course.json`).
Sur chaque appareil : **Réglages → Synchronisation**, avec un jeton ayant la seule
permission `gist`. Le jeton reste sur l'appareil. Un gist secret n'est pas listé,
mais toute personne ayant son lien peut le lire.

En cas de modification sur deux appareils, la plus récente gagne, élément par élément.
Une séance guidée en cours reste sur l'appareil où elle a commencé.

## Modifier le programme

Séances, objectifs, défis, quêtes et fiches sont dans `js/program.js`.
Après toute modification, incrémenter `CACHE` dans `sw.js`.

## Développement

```bash
python3 -m http.server      # puis http://localhost:8000
node --test tests/*.test.js
```

Police B612, licence SIL OFL (`fonts/OFL.txt`).
