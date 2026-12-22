/* Contenu du programme : phases, séances détaillées, défis, quêtes, fiches, listes.
   C'est le seul fichier à modifier pour changer l'entraînement. */

const Program = (function () {
  'use strict';

  const START = '2026-12-21'; // lundi de la semaine 1

  const PHASES = [
    { n: 'Régularité', g: 'Enchaîner des tours propres en série.' },
    { n: 'Vitesse', g: 'Garder de la vitesse dans les virages au lieu de freiner fort.' },
    { n: 'Pression', g: 'Voler juste avec un seul essai par manche.' },
    { n: 'Affûtage', g: 'Moins de volume, de la confiance, du matériel prêt.' }
  ];

  const TYPES = {
    sim: 'Simulateur', out: 'Dehors', rest: 'Repos', prep: 'Préparation',
    test: 'Course test', race: 'Course'
  };

  /* Une étape : nom, minutes en version complète, minutes en version courte
     (0 = étape sautée), consignes, options.
       cnt : compteur affiché pendant la séance
         laps  = tours propres / crashs     time  = tours chronométrés à saisir
         heats = manches finies / perdues   reps  = passages réussis / ratés
       tgt : série visée. Un tableau donne la valeur semaine après semaine
             dans la phase (la dernière valeur est conservée ensuite).
       ex  : fiche exercice liée. tip : conseil mis en avant. */
  const S = (n, m, s, d, o) => Object.assign({ n: n, m: m, s: s, d: d }, o || {});

  const WARM = (m, s) => S('Échauffement', m, s, [
    'Vol libre sur Tryp FPV ou Uncrashed, sans objectif.',
    'Relâche les épaules et desserre les doigts sur les sticks.'
  ], { tip: 'Si tes mains sont crispées, reste ici deux minutes de plus.' });

  const SESSIONS = {
    /* ---------- phase 1 : régularité ---------- */
    p0d0: {
      t: 'sim', h: 'Séries propres',
      why: 'La régularité se construit quand le tour propre devient ton réglage par défaut.',
      goal: '{tgt} tours d’affilée sans toucher une porte.',
      steps: [
        WARM(10, 5),
        S('Séries sans faute', 40, 20, [
          'Circuit de référence dans Liftoff, à une vitesse que tu maîtrises.',
          'Vole des séries de {tgt} tours.',
          'À la moindre touche, la série repart à zéro.'
        ], { cnt: 'laps', tgt: [3, 3, 5, 5, 8, 10], ex: 'regard', tip: 'Deux séries ratées de suite ? Ralentis de 10 % et repars.' }),
        S('Tours parfaits à 70 %', 10, 5, [
          'Baisse le rythme à 70 % de ta vitesse.',
          'Cherche la trajectoire idéale : milieu de chaque porte, sortie déjà orientée vers la suivante.'
        ], { cnt: 'laps', ex: 'trajectoire' })
      ]
    },
    p0d1: {
      t: 'sim', h: 'Technique',
      why: 'Isoler chaque figure évite de les apprendre en panique au milieu d’un tour.',
      goal: 'Chaque exercice réussi dans les deux sens.',
      steps: [
        WARM(10, 5),
        S('Virage serré autour d’un poteau', 10, 5, [
          '5 min dans un sens, 5 min dans l’autre.',
          'Garde le poteau à distance constante et reste au-dessus de 50 km/h.'
        ], { cnt: 'reps', ex: 'virage' }),
        S('Slalom', 10, 5, [
          '5 min en partant à gauche, 5 min en partant à droite.',
          'Cherche un rythme régulier, sans à-coup de gaz.'
        ], { cnt: 'reps', ex: 'slalom' }),
        S('Split-S au-dessus d’une porte', 10, 7, [
          'Passe au-dessus, retourne-toi, ressors dans la porte.',
          'Alterne la rotation par la gauche et par la droite.'
        ], { cnt: 'reps', ex: 'splits', tip: 'Coupe les gaz pendant la rotation, remets-les en fin de boucle.' }),
        S('Passage sous un obstacle bas', 10, 0, [
          'Approche rasante, stable, sans pomper sur les gaz.',
          'Fais-le dans les deux sens.'
        ], { cnt: 'reps', ex: 'bas' }),
        S('Enchaînement', 10, 8, [
          'Relie les quatre figures dans un même tour.',
          'Continue même si une figure est moyenne : l’objectif est l’enchaînement.'
        ], { cnt: 'laps' })
      ]
    },
    p0d3: {
      t: 'sim', h: 'Chrono de référence',
      why: 'Sans mesure régulière, impossible de savoir ce qui progresse.',
      goal: 'Un meilleur tour et 3 tours d’affilée chronométrés.',
      steps: [
        WARM(10, 5),
        S('Reconnaissance', 10, 5, [
          'Tours lents sur le circuit de référence.',
          'Repère les deux virages où tu hésites.'
        ], { ex: 'reco' }),
        S('3 essais de 5 tours', 30, 15, [
          'Un essai, c’est 5 tours complets, crash compris.',
          'Entre deux essais, pose la radio une minute.',
          'Saisis tes temps : l’app calcule ton meilleur tour et tes 3 meilleurs d’affilée.'
        ], { cnt: 'time', tip: 'Vise des tours qui se ressemblent, le record viendra tout seul.' }),
        S('Bilan', 10, 5, [
          'Quel virage t’a coûté le plus de temps ?',
          'Écris-le dans la note : tu le travailleras lundi.'
        ])
      ]
    },
    p0d4: {
      t: 'sim', h: 'Course du jour à vue',
      why: 'Le premier essai sur un tracé inconnu, c’est exactement ce qui t’attend en club.',
      goal: 'Finir le premier essai sans crash.',
      steps: [
        WARM(8, 5),
        S('Respiration', 2, 2, [
          'Inspire 4 secondes, expire 6 secondes, six fois.',
          'Même rituel ici et le jour de la course.'
        ], { ex: 'souffle' }),
        S('Premier essai, il compte', 10, 8, [
          'Course quotidienne Liftoff, un seul essai.',
          'Pas de reset. Si tu touches, tu repars et tu finis.'
        ], { cnt: 'heats', tip: 'Vole à 80 % : finir proprement vaut mieux qu’un temps brillant.' }),
        S('5 essais d’apprentissage', 20, 10, [
          'Change une seule chose par essai.',
          'Compare avec ton premier essai.'
        ], { cnt: 'time' }),
        S('Bilan', 5, 0, ['Note ce que tu aurais aimé savoir avant le premier essai.'])
      ]
    },
    p0d5: {
      t: 'out', h: 'Ovale ou 8',
      why: 'Transférer sur le vrai drone la propreté acquise au simu.',
      goal: 'Des séries de 3 tours sans toucher une porte.',
      gear: ['3 portes', '8 batteries', 'Hélices de rechange', 'Outils', 'DVR ou téléphone pour le chrono'],
      steps: [
        S('Installation et contrôles', 15, 10, [
          '3 portes en ovale ou en 8, avec de la marge derrière chacune.',
          'Hélices serrées, antennes en place, failsafe testé.',
          'Zone dégagée et un observateur à côté de toi.'
        ], { ex: 'ovale' }),
        S('Batterie 1 : échauffement', 8, 6, ['Vol tranquille autour des portes, puis à travers.'], { cnt: 'laps' }),
        S('Batteries 2 à 6 : séries', 45, 25, [
          'Séries de 3 tours sans toucher.',
          'Lance le chrono au téléphone ou relis le DVR.',
          'Change de sens à la batterie 4.'
        ], { cnt: 'laps', tgt: [3], tip: 'Pose-toi dès que la tension chute : une batterie abîmée coûte une séance.' }),
        S('Batteries 7 et 8 : libre', 14, 0, ['Fais-toi plaisir, sans prendre de risque pour le matériel.']),
        S('Rangement', 8, 4, ['Contrôle bras, vis et hélices.', 'Batteries remises en stockage en rentrant.'])
      ]
    },
    p0d6: {
      t: 'sim', h: 'Multijoueur propre',
      why: 'Voler entouré, sans se laisser aspirer par le rythme des autres.',
      goal: 'Finir chaque course sans crash.',
      steps: [
        WARM(10, 5),
        S('Lobbies course', 40, 20, [
          'Lobbies course sur Liftoff.',
          'La priorité est de finir. Le classement vient après.',
          'Laisse filer les pilotes agressifs au départ : beaucoup crashent au premier tour.'
        ], { cnt: 'heats', ex: 'depart' }),
        S('Retour au calme', 10, 5, ['Quelques tours lents et propres.', 'Termine sur un bon tour.'], { cnt: 'laps' })
      ]
    },

    /* ---------- phase 2 : vitesse ---------- */
    p1d0: {
      t: 'sim', h: 'Séries rapides',
      why: 'Aller vite une fois ne suffit pas, il faut pouvoir le refaire.',
      goal: 'Moins de 5 % d’écart entre ton tour le plus lent et le plus rapide.',
      steps: [
        WARM(10, 5),
        S('Séries à 90 %', 40, 20, [
          'Séries de {tgt} tours à 90 % de ta vitesse maximale.',
          'Saisis tes temps et surveille l’écart, pas le record.'
        ], { cnt: 'time', tgt: [5], tip: 'Un écart qui grandit veut dire que tu voles trop près de ta limite.' }),
        S('Tours parfaits à 70 %', 10, 5, ['Redescends à 70 % et retrouve des trajectoires propres.'], { cnt: 'laps', ex: 'trajectoire' })
      ]
    },
    p1d1: {
      t: 'sim', h: 'Trajectoires',
      why: 'Le temps se gagne dans les deux virages où tu freines le plus.',
      goal: '10 passages par virage au-dessus de 50 km/h.',
      steps: [
        WARM(10, 5),
        S('Virage n°1', 20, 10, [
          'Prends le virage où tu freines le plus.',
          '10 passages : entrée large, sortie serrée.',
          'Regarde la porte suivante avant de franchir celle-ci.'
        ], { cnt: 'reps', tgt: [10], ex: 'trajectoire', tip: 'Contrôle ta vitesse à l’OSD, pas à la sensation.' }),
        S('Virage n°2', 20, 10, ['Même travail sur le deuxième virage le plus lent.'], { cnt: 'reps', tgt: [10], ex: 'virage' }),
        S('Tours complets', 10, 5, ['Replace les deux virages dans un tour entier.'], { cnt: 'time' })
      ]
    },
    p1d3: {
      t: 'sim', h: 'Chrono technique',
      why: 'Un circuit plus exigeant montre si tes bases tiennent.',
      goal: '3 essais de 5 tours sur un tracé avec dive et split-S.',
      steps: [
        WARM(10, 5),
        S('Dive et split-S à part', 10, 5, ['Isole les deux figures avant de les mettre dans un tour.'], { cnt: 'reps', ex: 'dive' }),
        S('3 essais de 5 tours', 30, 15, [
          'Garde le même circuit pendant toute la phase pour comparer.',
          'Saisis chaque temps.'
        ], { cnt: 'time' }),
        S('Bilan', 10, 5, ['Compare avec la semaine dernière dans l’onglet Progrès.'])
      ]
    },
    p1d4: {
      t: 'sim', h: 'Ghost et analyse',
      why: 'Ton meilleur replay te montre où tu perds du temps.',
      goal: 'Deux endroits précis à corriger.',
      steps: [
        WARM(5, 5),
        S('Contre ton ghost', 20, 12, ['Cours contre ton meilleur replay.', 'Repère où il prend de l’avance.'], { cnt: 'time' }),
        S('Relecture', 10, 8, ['Revois ton enregistrement au ralenti.', 'Note les 2 endroits où tu perds le plus.']),
        S('Correction', 10, 0, ['Rejoue uniquement ces deux passages.'], { cnt: 'reps', ex: 'regard' })
      ]
    },
    p1d5: {
      t: 'out', h: 'Parcours 5 à 6 portes',
      why: 'Apprendre un vrai tracé par morceaux, comme en course.',
      goal: '3 tours chronométrés propres.',
      gear: ['5 à 6 portes', '9 batteries', 'Hélices de rechange', 'Outils', 'DVR ou téléphone pour le chrono'],
      steps: [
        S('Installation et contrôles', 15, 10, [
          'Un virage serré, un passage bas et un dive si possible.',
          'Hélices, antennes, failsafe, zone dégagée, observateur.'
        ]),
        S('Batterie 1 : reconnaissance', 7, 5, ['Deux tours lents, puis allure normale.'], { ex: 'reco' }),
        S('Batteries 2 à 7 : par sections', 50, 25, [
          'Travaille une section à la fois.',
          'Relie-les ensuite dans le tour complet.'
        ], { cnt: 'reps', ex: 'trajectoire' }),
        S('Batteries 8 et 9 : chrono', 18, 12, ['3 tours chronométrés pour de vrai, par batterie.'], { cnt: 'time', tgt: [3] }),
        S('Rangement', 10, 5, ['Contrôle du drone, batteries en stockage.'])
      ]
    },
    p1d6: {
      t: 'sim', h: 'Multijoueur, objectif top 3',
      why: 'Tenir ton rythme quand il y a un enjeu.',
      goal: 'Un top 3 dans le lobby, sans risque inutile.',
      steps: [
        WARM(10, 5),
        S('Lobbies course', 40, 20, ['Vise le top 3 du lobby.', 'Attaque dans les zones que tu maîtrises, assure ailleurs.'], { cnt: 'heats', ex: 'depart' }),
        S('Retour au calme', 10, 5, ['Tours lents et propres pour finir.'], { cnt: 'laps' })
      ]
    },

    /* ---------- phase 3 : pression ---------- */
    p2d0: {
      t: 'sim', h: 'Format course',
      why: 'Un seul essai par manche : c’est là que le stress se travaille.',
      goal: 'Finir 8 manches sur 8.',
      steps: [
        WARM(10, 5),
        S('Respiration', 2, 2, ['Inspire 4 secondes, expire 6 secondes, six fois.'], { ex: 'souffle' }),
        S('8 manches de 3 tours', 40, 20, [
          'Départ posé, un seul essai par manche.',
          'Un crash, c’est une manche perdue.',
          'Une minute de pause radio posée entre deux manches.'
        ], { cnt: 'heats', tgt: [8], shortTgt: 4, ex: 'depart', tip: 'Refais le même rituel avant chaque manche.' }),
        S('Bilan', 8, 3, ['Combien de manches finies ? Qu’est-ce qui a causé les crashs ?'])
      ]
    },
    p2d1: {
      t: 'sim', h: 'Départs et porte 1',
      why: 'La plupart des manches se perdent avant la deuxième porte.',
      goal: '10 départs propres sur 10.',
      steps: [
        WARM(8, 5),
        S('Départs', 26, 13, ['Décollage, accélération, porte 1, puis tu recommences.', 'Compte uniquement les passages au milieu de la porte.'], { cnt: 'reps', tgt: [10], ex: 'depart' }),
        S('Points faibles', 26, 12, ['Reprends les virages notés dans ton journal.'], { cnt: 'reps', ex: 'trajectoire' })
      ]
    },
    p2d3: {
      t: 'sim', h: 'Multijoueur sous pression',
      why: 'Chaque course compte, sans retour en arrière possible.',
      goal: 'Aucun reset en cours de course.',
      steps: [
        WARM(10, 5),
        S('Courses comptées', 42, 21, ['Lobbies course, tu notes chaque résultat.', 'Pas de reset : si tu tombes, tu repars et tu finis.'], { cnt: 'heats' }),
        S('Bilan', 8, 4, ['Note ton niveau de stress et ce qui l’a fait monter.'], { ex: 'souffle' })
      ]
    },
    p2d4: {
      t: 'sim', h: 'Tracé inconnu',
      why: 'C’est le déroulé exact des essais en club.',
      goal: '3 manches comptées sur un tracé découvert le jour même.',
      steps: [
        WARM(8, 5),
        S('2 tours de reconnaissance', 10, 6, ['Choisis un tracé que tu ne connais pas.', 'Deux tours lents, pas un de plus.'], { ex: 'reco' }),
        S('3 manches comptées', 20, 12, ['Un seul essai chacune.'], { cnt: 'heats', tgt: [3] }),
        S('Bilan', 7, 2, ['Qu’as-tu raté pendant la reconnaissance ?'])
      ]
    },
    p2d5: {
      t: 'out', h: 'Journée de course',
      why: 'Répéter la vraie journée, attentes et réparations comprises.',
      goal: '3 manches de 3 tours sans crash.',
      gear: ['Portes', '8 batteries', 'Hélices et un bras de rechange', 'Outils', 'Les deux drones si possible'],
      steps: [
        S('Installation et contrôles', 20, 12, ['Hélices, antennes, failsafe, zone dégagée, observateur.', 'Vérifie canal et image avec un ami si possible.']),
        S('Essais', 15, 10, ['Reconnaissance puis deux batteries d’allure normale.'], { ex: 'reco' }),
        S('3 manches de 3 tours', 45, 28, ['Un seul essai par manche.', 'De vraies pauses entre les manches, comme en club.'], { cnt: 'heats', tgt: [3], ex: 'souffle' }),
        S('Atelier chronométré', 20, 0, ['Change une hélice ou un bras en moins de 10 min.'], { tip: 'Prépare tes outils dans l’ordre où tu t’en sers.' }),
        S('Rangement et bilan', 20, 10, ['Contrôle du drone, batteries en stockage.', 'Note ce qui a manqué dans ton sac.'])
      ]
    },
    p2d6: {
      t: 'sim', h: 'Endurance',
      why: 'La régularité doit tenir quand la fatigue arrive.',
      goal: '20 tours d’affilée sans reset.',
      steps: [
        WARM(10, 5),
        S('20 tours sans reset', 40, 20, ['Si tu crashes, tu repars sans relancer la course.', 'Garde une allure que tu peux tenir jusqu’au bout.'], { cnt: 'laps', tgt: [20], shortTgt: 10, ex: 'regard' }),
        S('Retour au calme', 10, 5, ['Vol libre, sans objectif.'])
      ]
    },

    /* ---------- phase 4 : affûtage ---------- */
    p3d0: {
      t: 'sim', h: 'Séries propres, confiance',
      why: 'Arriver au jour J avec des sensations nettes.',
      goal: 'Uniquement des tours propres.',
      steps: [
        WARM(8, 5),
        S('Tours propres', 27, 15, ['Tracé proche de celui de la course.', 'Aucun chrono à battre.'], { cnt: 'laps', tgt: [5], ex: 'regard' }),
        S('Dernier tour parfait', 5, 5, ['Arrête-toi dès que tu en as réussi un.'], { cnt: 'laps' })
      ]
    },
    p3d1: {
      t: 'sim', h: 'Départs',
      why: 'Rendre le départ automatique.',
      goal: 'Une vingtaine de départs tranquilles.',
      steps: [
        WARM(5, 3),
        S('Départ, porte 1, porte 2', 20, 12, ['Une vingtaine de fois, sans forcer.'], { cnt: 'reps', tgt: [20], shortTgt: 10, ex: 'depart' }),
        S('Respiration', 5, 3, ['Inspire 4 secondes, expire 6 secondes.', 'Visualise ton départ, porte par porte.'], { ex: 'souffle' })
      ]
    },
    p3d3: {
      t: 'sim', h: 'Format course léger',
      why: 'Garder le rythme de course sans se fatiguer.',
      goal: '4 manches finies sur 4.',
      steps: [
        WARM(8, 5),
        S('4 manches de 3 tours', 26, 15, ['Un seul essai chacune, départ posé.'], { cnt: 'heats', tgt: [4], shortTgt: 2, ex: 'depart' }),
        S('Bilan', 6, 0, ['Écris une phrase que tu te diras avant la première manche.'])
      ]
    },
    p3d4: {
      t: 'prep', h: 'Atelier matériel',
      why: 'Une panne évitée vaut mieux qu’une réparation rapide.',
      goal: 'Deux drones prêts et identiques.',
      steps: [
        S('Drone principal', 25, 15, ['Vis, hélices, antennes, faisceaux.', 'Canal vidéo et puissance conformes au règlement.']),
        S('Drone de secours', 20, 10, ['Mêmes rates et même angle de caméra que le principal.']),
        S('Batteries et sac', 15, 5, ['Batteries au stockage.', 'Coche la liste « Course » dans l’onglet Matériel.'])
      ]
    },
    p3d5: {
      t: 'out', h: 'Sortie légère',
      why: 'Garder la main, sans casser.',
      goal: 'Finir sur un bon vol.',
      gear: ['3 portes', '6 batteries maximum', 'Hélices de rechange', 'Outils'],
      steps: [
        S('Installation et contrôles', 12, 8, ['Hélices, antennes, failsafe, zone dégagée, observateur.']),
        S('Tours propres', 40, 18, ['6 batteries maximum.', 'Arrête-toi sur un bon vol, même s’il reste des batteries.'], { cnt: 'laps', tgt: [3] }),
        S('Rangement', 8, 4, ['Contrôle complet du drone.'])
      ]
    },

    /* ---------- remplacements et jours particuliers ---------- */
    altout: {
      t: 'sim', h: 'Sortie remplacée au simu',
      why: 'La météo ne coûte pas une séance : tu gardes le même travail, au chaud.',
      goal: 'Des séries propres dans les conditions du terrain.',
      steps: [
        WARM(10, 5),
        S('Tracé simple, comme dehors', 30, 15, ['Choisis un tracé court à 3 à 6 portes.', 'Vole par « batteries » de 3 min, puis pose la radio une minute.'], { cnt: 'laps', tgt: [3], tip: 'Règle le drone du simu proche du tien en poids et en puissance.' }),
        S('Manches comptées', 20, 10, ['3 tours, un seul essai.'], { cnt: 'heats' })
      ]
    },
    outfree: {
      t: 'out', h: 'Vol libre dehors',
      why: 'Une éclaircie se saisit : voler en vrai compte, même sans portes.',
      goal: 'Voler proprement et ramener le drone entier.',
      gear: ['Batteries chargées', 'Hélices de rechange', 'Outils'],
      steps: [
        S('Contrôles', 8, 5, ['Hélices serrées, antennes en place, failsafe testé.', 'Zone dégagée et un observateur à côté de toi.']),
        S('Vol libre', 30, 15, ['Première batterie tranquille, puis à ton envie.', 'Avec des portes ou des repères, compte tes tours propres.'], { cnt: 'laps', tip: 'Pose-toi dès que la tension chute.' }),
        S('Rangement', 7, 5, ['Contrôle bras, vis et hélices.', 'Batteries remises en stockage en rentrant.'])
      ]
    },
    free: {
      t: 'sim', h: 'Freestyle plaisir',
      why: 'Voler pour le plaisir entretient la main et l’envie.',
      goal: 'T’amuser.',
      steps: [S('Vol libre', 30, 15, ['Tryp FPV ou Uncrashed, sans aucun chrono.'])]
    },
    rest: {
      t: 'rest', h: 'Repos',
      why: 'C’est pendant le repos que les automatismes se fixent.',
      goal: 'Rien à faire. 30 min de freestyle si l’envie est là.',
      steps: []
    },
    test: {
      t: 'test', h: 'Course test au club',
      why: 'Vis-la comme la vraie : routine, essais, manches.',
      goal: 'Finir toutes tes manches.',
      gear: ['Les deux drones', '10 batteries', 'Kit de réparation', 'Licence et inscription'],
      steps: [
        S('Installation', 30, 30, ['Contrôle technique, canal vidéo attribué, stand rangé.']),
        S('Essais', 30, 30, ['Deux tours lents, puis allure de course.'], { ex: 'reco' }),
        S('Manches', 100, 100, ['Même rituel avant chaque manche.', 'Saisis tes résultats dans l’onglet Jour J.'], { cnt: 'heats', ex: 'souffle' }),
        S('Bilan', 20, 20, ['Résultat, stress, matériel manquant.'])
      ]
    },
    eve: {
      t: 'prep', h: 'Veille de course',
      why: 'Tout préparer ce soir pour ne penser qu’à voler demain.',
      goal: 'Sac fermé, batteries chargées, coucher tôt.',
      steps: [
        S('Batteries et sac', 10, 10, ['Charge tout sous surveillance.', 'Coche la liste « Course » dans l’onglet Matériel.']),
        S('Simu tranquille', 20, 10, ['Quelques tours propres, puis tu éteins.'], { cnt: 'laps' })
      ]
    },
    race: {
      t: 'race', h: 'Jour J',
      why: 'La finale se gagne en finissant toutes ses manches.',
      goal: 'Des manches propres, l’une après l’autre.',
      gear: ['Les deux drones', '10 batteries', 'Kit de réparation', 'Licence et inscription'],
      steps: [
        S('Arrivée et installation', 45, 45, ['Arrive tôt, repère le stand et le circuit.', 'Contrôle technique et canal vidéo.']),
        S('Essais', 45, 45, ['Deux tours lents, puis allure de course.'], { ex: 'reco' }),
        S('Manches', 180, 180, ['Rituel, respiration, départ.', 'Saisis tes résultats dans l’onglet Jour J.'], { cnt: 'heats', ex: 'souffle' })
      ]
    },
    after: { t: 'rest', h: 'Après la course', why: 'Le bilan à froid prépare la prochaine saison.', goal: 'Note ce qui a marché et ce qui a coûté du temps.', steps: [] }
  };

  const WEEK = [0, 1, 2, 3].map(p => [0, 1, 2, 3, 4, 5, 6].map(d => SESSIONS['p' + p + 'd' + d] ? 'p' + p + 'd' + d : 'rest'));

  /* Séances proposées pour un vol dehors ajouté en plus du programme. */
  const OUTS = ['outfree', 'p0d5', 'p1d5', 'p2d5', 'p3d5'];

  const DEFIS = [
    'Fixer tes rates et ton angle de caméra, identiques sur le simu et le drone',
    '5 tours d’affilée sans crash sur le circuit de référence',
    'Lire le règlement du club et choisir analogique ou HD',
    'Dehors : 3 séries de 3 tours sans toucher une porte',
    '10 tours d’affilée sans crash',
    '3 tours d’affilée à moins de 5 % de ton meilleur tour',
    'Battre de 5 % ton record de la phase 1',
    'Course du jour à vue : finir le premier essai sans crash',
    'Dehors : 3 tours chronométrés propres sur 5 portes',
    'Un tour complet sans passer sous 50 km/h',
    'Finir dans le top 3 d’un lobby multijoueur',
    '15 tours d’affilée sans crash',
    'Battre de 10 % ton record de début de phase 2',
    'Course test n°1, ou journée chronométrée avec des amis',
    '8 manches format course finies sur 8',
    'Porte 1 passée proprement 10 départs sur 10',
    '20 tours d’affilée sans reset',
    'Dehors : 3 manches de 3 tours sans crash',
    'Réparer une hélice et un bras en moins de 10 min',
    'Course test n°2, ou mini-course entre amis',
    '3 courses multijoueur d’affilée sans crash',
    '2 drones prêts, 10 batteries, kit de réparation complet',
    'Une semaine de format course à 90 % de manches finies',
    'Jour J : finir toutes tes manches'
  ];

  /* Quêtes du jour. auto(logs du jour) : validée toute seule par le journal.
     sheet : validée en ouvrant une fiche. Sinon, à cocher à la main. */
  const sum = (l, k) => l.reduce((a, e) => a + (+e[k] || 0), 0);
  const flown = l => l.filter(e => e.type !== 'prep');
  const QUESTS = {
    first: { h: 'Noter la séance du jour', on: ['sim', 'out', 'prep', 'test', 'race'], auto: l => l.length > 0 },
    run5: { h: 'Voler 5 tours propres d’affilée', on: ['sim', 'out'], auto: l => l.some(e => +e.run >= 5) },
    crash: { h: 'Finir la séance avec 3 crashs maximum', on: ['sim', 'out', 'test', 'race'], auto: l => flown(l).some(e => e.crash !== '' && e.crash != null) && sum(l, 'crash') <= 3 },
    note: { h: 'Écrire dans la note où tu perds du temps', on: ['sim', 'out', 'test'], auto: l => l.some(e => e.note) },
    chrono: { h: 'Enregistrer un meilleur tour', on: ['sim', 'out'], auto: l => l.some(e => +e.best > 0) },
    sheet: { h: 'Relire une fiche exercice', on: ['sim', 'rest', 'prep'], sheet: true },
    breath: { h: 'Six respirations lentes avant le premier chrono', on: ['sim', 'out', 'test', 'race'] },
    slow: { h: 'Commencer par un tour volontairement lent', on: ['sim', 'out'] },
    batt: { h: 'Remettre les batteries en tension de stockage', on: ['out', 'rest', 'prep', 'test'] },
    visual: { h: 'Visualiser ton circuit porte par porte, les yeux fermés', on: ['rest', 'prep', 'race'] },
    props: { h: 'Inspecter les hélices et les vis d’un drone', on: ['rest', 'out', 'prep', 'race'] },
    screen: { h: 'Regarder une course FPV et repérer une trajectoire', on: ['rest'] }
  };

  const RANKS = [[0, 'Hélices neuves'], [300, 'Pilote de parking'], [900, 'Chasseur de portes'], [2000, 'Ligne propre'],
    [3500, 'Métronome'], [5500, 'Qualifié'], [8000, 'Finaliste'], [10500, 'Podium']];

  /* nom, description, valeur atteinte, valeur à atteindre */
  const BADGES = [
    ['Premier log', 'Noter une première séance', s => s.n, 1],
    ['Trois propres', '3 tours d’affilée sans crash', s => s.maxRun, 3],
    ['Cinq propres', '5 tours d’affilée sans crash', s => s.maxRun, 5],
    ['Dix propres', '10 tours d’affilée sans crash', s => s.maxRun, 10],
    ['Vingt propres', '20 tours d’affilée sans crash', s => s.maxRun, 20],
    ['Métronome', '3 tours à moins de 5 % du meilleur', s => s.metro ? 1 : 0, 1],
    ['Une semaine', '7 jours de série', s => s.longest, 7],
    ['Trois semaines', '21 jours de série', s => s.longest, 21],
    ['Dix heures', '10 h de simulateur', s => Math.floor(s.simMin / 60), 10],
    ['Cinquante heures', '50 h de simulateur', s => Math.floor(s.simMin / 60), 50],
    ['Terrain', '5 séances dehors', s => s.out, 5],
    ['Habitué du champ', '15 séances dehors', s => s.out, 15],
    ['Chasseur de records', '5 records battus', s => s.prs, 5],
    ['Baptême', 'Une première course', s => s.tests, 1],
    ['Défis x5', '5 défis de la semaine réussis', s => s.defis, 5],
    ['Défis x15', '15 défis de la semaine réussis', s => s.defis, 15],
    ['Aventurier', '30 quêtes du jour réussies', s => s.quests, 30],
    ['Mi-parcours', '12 portes franchies', s => s.gates, 12]
  ];

  /* Fiches. Schéma : p = trajectoire, g = portes [x, y, angle], o = obstacles [x, y],
     l = légendes [x, y, texte]. Repère 320 x 170. */
  const SHEETS = {
    regard: { h: 'Regard et rythme', k: 'Bases', view: 'Vue de dessus',
      d: 'Tes mains suivent tes yeux. Regarde toujours une porte plus loin que celle que tu franchis.',
      steps: ['À l’approche, fixe le centre de la porte.', 'Un instant avant de la franchir, cherche déjà la suivante.', 'Garde les gaz les plus constants possible.'],
      err: ['Fixer le montant de la porte : tu iras dedans.', 'Regarder l’OSD en plein virage.'],
      ok: '5 tours propres sans correction brusque.',
      svg: { p: 'M20 140C70 140 70 85 105 85S170 85 200 60 250 35 300 35', g: [[105, 85, 0], [205, 57, -35]], dash: 'M105 85L205 57', l: [[82, 128, 'ici'], [150, 32, 'tu regardes là']] } },
    trajectoire: { h: 'Entrée large, sortie serrée', k: 'Vitesse', view: 'Vue de dessus',
      d: 'Élargis avant le virage pour sortir déjà aligné sur la porte suivante, sans devoir freiner.',
      steps: ['Écarte-toi avant la porte, du côté opposé au virage.', 'Commence à tourner tôt, avant la porte.', 'Passe près du montant intérieur.', 'Remets des gaz dès que tu vois la porte suivante.'],
      err: ['Tourner seulement après la porte : la sortie devient trop large.', 'Couper les gaz à fond, puis tout remettre.'],
      ok: '10 passages au-dessus de 50 km/h.',
      svg: { p: 'M20 60C100 10 200 15 215 85S235 150 300 150', g: [[213, 80, 80], [290, 150, 0]], l: [[70, 72, 'large'], [140, 118, 'serré']] } },
    virage: { h: 'Virage serré', k: 'Bases', view: 'Vue de dessus',
      d: 'Tourner autour d’un point sans perdre d’altitude ni de vitesse.',
      steps: ['Incline-toi avec le roll.', 'Tire sur le pitch et accompagne avec le yaw.', 'Ajoute un peu de gaz pour garder l’altitude.', 'Garde le poteau à la même place dans l’image.'],
      err: ['Tourner au yaw seul : le drone dérape vers l’extérieur.', 'Oublier les gaz : tu descends à chaque tour.'],
      ok: '5 tours complets dans chaque sens, à distance constante.',
      svg: { p: 'M30 145C90 150 110 130 105 90A55 55 0 1 1 160 145C200 145 240 145 300 145', o: [[160, 90]], l: [[140, 116, 'poteau']] } },
    slalom: { h: 'Slalom', k: 'Bases', view: 'Vue de dessus',
      d: 'Changer d’appui avec un rythme régulier, sans à-coup.',
      steps: ['Commence le virage suivant au moment où tu croises la ligne des poteaux.', 'Passe près des poteaux, pas loin.', 'Garde des gaz constants et laisse le roll faire le travail.'],
      err: ['Attendre d’avoir dépassé le poteau pour tourner.', 'Accélérer à chaque poteau jusqu’à déborder.'],
      ok: '5 slaloms de suite sans toucher, en partant de chaque côté.',
      svg: { p: 'M15 85C40 40 80 40 100 85S160 130 180 85 240 40 260 85 295 115 308 105', o: [[60, 85], [140, 85], [220, 85]] } },
    splits: { h: 'Split-S', k: 'Figures', view: 'Vue de côté',
      d: 'Passer au-dessus d’une porte, se retourner et revenir dedans en sens inverse.',
      steps: ['Passe au-dessus de la porte avec de la marge.', 'Fais un demi-tonneau pour te mettre sur le dos.', 'Coupe presque les gaz et tire sur le pitch.', 'Remets des gaz quand l’horizon revient, face à la porte.'],
      err: ['Garder les gaz sur le dos : tu fonces vers le sol.', 'Commencer trop bas.', 'Se retourner trop tôt : la porte est encore sous toi.'],
      ok: '8 réussites sur 10, de chaque côté.',
      svg: { p: 'M20 35H190C265 35 265 120 190 120H20', g: [[120, 120, 0]], ground: 1, l: [[150, 24, 'demi-tonneau'], [205, 82, 'pitch']] } },
    dive: { h: 'Dive', k: 'Figures', view: 'Vue de côté',
      d: 'Plonger dans une porte horizontale ou le long d’une tour.',
      steps: ['Monte et vise un point juste après la porte haute.', 'Coupe les gaz et bascule le pitch vers le bas.', 'Traverse, puis tire progressivement sur le pitch.', 'Remets des gaz avant d’être à plat.'],
      err: ['Basculer trop tard et retomber derrière la porte.', 'Remettre les gaz nez vers le sol.'],
      ok: '8 réussites sur 10 avec une sortie à plat.',
      svg: { p: 'M20 125C70 120 95 25 135 25S165 60 165 90 190 130 300 130', g: [[163, 72, 90]], ground: 1, l: [[182, 40, 'gaz coupés'], [205, 112, 'gaz']] } },
    bas: { h: 'Passage bas', k: 'Figures', view: 'Vue de côté',
      d: 'Glisser sous un obstacle sans rebond d’altitude.',
      steps: ['Descends bien avant l’obstacle.', 'Stabilise ta hauteur, gaz constants.', 'Garde de la vitesse : le drone est plus stable.', 'Remonte seulement une fois l’obstacle passé.'],
      err: ['Descendre au dernier moment.', 'Pomper sur les gaz sous l’obstacle.'],
      ok: '10 passages sans toucher ni l’obstacle ni le sol.',
      svg: { p: 'M20 50C70 50 80 125 130 125H200C240 125 250 60 300 60', bar: [150, 95, 50], ground: 1, l: [[140, 84, 'obstacle']] } },
    ovale: { h: 'Ovale et 8', k: 'Terrain', view: 'Vue de dessus',
      d: 'Deux tracés à 3 portes, rapides à installer, pour travailler dehors.',
      steps: ['Place deux portes face à face, à une trentaine de mètres si la place le permet.', 'Ajoute la troisième au milieu : tangente pour l’ovale, en croisement pour le 8.', 'Laisse une zone libre derrière chaque porte.', 'Change de sens à mi-séance.'],
      err: ['Mettre une porte devant un arbre ou une clôture.', 'Se placer dans l’axe d’une sortie de virage.'],
      ok: '3 séries de 3 tours sans toucher, dans chaque sens.',
      svg: { p: 'M160 85C120 30 40 30 40 85S120 140 160 85 280 30 280 85 200 140 160 85Z', g: [[160, 85, 55], [40, 85, 90], [280, 85, 90]] } },
    depart: { h: 'Départ et porte 1', k: 'Course', view: 'Vue de dessus',
      d: 'Quitter la grille proprement compte plus que d’être premier à la porte 1.',
      steps: ['Pose le drone bien aligné et vérifie l’angle.', 'Doigts prêts, regard déjà sur la porte 1.', 'Gaz francs, puis pitch progressif.', 'Vise le milieu de la porte, pas la corde.'],
      err: ['Pitcher avant d’avoir décollé.', 'Suivre le drone de devant au lieu de regarder la porte.'],
      ok: '10 départs propres sur 10.',
      svg: { p: 'M35 115C110 115 160 85 215 85H305', g: [[215, 85, 0]], o: [[35, 55], [35, 85], [35, 115]], l: [[16, 34, 'grille'], [192, 38, 'porte 1']] } },
    reco: { h: 'Reconnaître un tracé', k: 'Course', view: 'Vue de dessus',
      d: 'Deux tours lents suffisent pour apprendre un circuit, si tu sais quoi chercher.',
      steps: ['À pied ou à l’écran, récite l’ordre des portes.', 'Tour 1 : ordre et sens de passage.', 'Tour 2 : repères visuels avant chaque virage.', 'Choisis deux endroits où tu voleras en sécurité.'],
      err: ['Aller vite dès le premier tour.', 'Apprendre les portes sans apprendre les transitions.'],
      ok: 'Tu récites tout le tracé les yeux fermés.',
      svg: { p: 'M40 130V60C40 20 120 20 120 60S200 110 200 70 280 30 280 75V130', g: [[40, 90, 90], [120, 62, 90], [200, 76, 90], [280, 100, 90]], l: [[52, 94, '1'], [132, 54, '2'], [212, 92, '3'], [258, 104, '4']] } },
    souffle: { h: 'Respiration avant une manche', k: 'Mental', breath: 1,
      d: 'Une expiration plus longue que l’inspiration aide à faire redescendre la tension.',
      steps: ['Pose la radio et relâche les épaules.', 'Inspire par le nez pendant 4 secondes.', 'Expire doucement pendant 6 secondes.', 'Répète six fois, soit une minute.', 'Dis-toi une phrase courte, toujours la même.'],
      err: ['Le faire seulement le jour de la course.', 'Retenir son souffle au départ.'],
      ok: 'Le rituel est devenu automatique avant chaque chrono.' }
  };

  const CHECK = {
    sortie: ['Batteries chargées', 'Radio chargée', 'Lunettes chargées et antennes vissées', 'Hélices de rechange', 'Outils et fer à souder', 'Portes et piquets', 'Sangles de batterie', 'Failsafe testé', 'Zone de vol autorisée vérifiée', 'Un observateur à côté de moi'],
    course: ['Drone principal contrôlé', 'Drone de secours avec les mêmes réglages', '10 batteries', 'Chargeur et rallonge', 'Bras, hélices et moteur de rechange', 'Antennes et VTX de rechange', 'Outils et fer à souder', 'Radio et lunettes chargées', 'Licence, assurance et inscription', 'Règlement et canaux vidéo relus', 'Eau, repas, chaise et vêtements chauds'],
    routine: ['Arrivé tôt, stand installé', 'Contrôle technique passé', 'Canal vidéo vérifié avec l’organisation', 'Tracé reconnu à pied', 'Ordre des portes récité', 'Essais faits, deux zones de sécurité choisies', 'Batterie de la première manche prête']
  };

  const RITUAL = [
    ['10 min avant', 'Batterie pleine, hélices serrées, canal confirmé.'],
    ['5 min avant', 'Récite le tracé porte par porte.'],
    ['2 min avant', 'Six respirations : 4 secondes, puis 6 secondes.'],
    ['Au départ', 'Regard sur la porte 1. Vole à 80 % au premier tour.'],
    ['Après', 'Une chose réussie, une chose à corriger. Puis on passe à la suite.']
  ];

  return { START, PHASES, TYPES, SESSIONS, WEEK, OUTS, DEFIS, QUESTS, RANKS, BADGES, SHEETS, CHECK, RITUAL };
})();
