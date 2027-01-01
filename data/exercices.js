// Bibliothèque d'exercices. mode : façon de compter la charge. art : zones articulaires nettement sollicitées (mode reprise).
export const GROUPES = ['Pectoraux', 'Dos', 'Biceps', 'Triceps', 'Épaules', 'Jambes', 'Abdominaux', 'Cardio'];
export const MUSCLES = { chest: 'Pectoraux', 'upper-back': 'Haut du dos', trapezius: 'Trapèzes', 'lower-back': 'Lombaires', deltoids: 'Épaules', biceps: 'Biceps', triceps: 'Triceps', forearm: 'Avant-bras', abs: 'Abdominaux', obliques: 'Obliques', gluteal: 'Fessiers', quadriceps: 'Quadriceps', hamstring: 'Ischio-jambiers', adductors: 'Adducteurs', calves: 'Mollets' };
export const ZONES = { genou: 'Genou', hanche: 'Hanche', cheville: 'Cheville', lombaires: 'Bas du dos', epaule: 'Épaule', coude: 'Coude', poignet: 'Poignet' };
export const MODES = {
  total: ['Charge totale', 'Poids affiché par la machine, ou barre et disques compris.'],
  cote: ['Par côté', 'Disques chargés sur un seul côté. Le volume compte les deux.'],
  halteres: ['Par haltère', "Poids d'un seul haltère. Le volume compte les deux."],
  assist: ['Assistance', "Poids d'aide de la machine : moins il y en a, plus c'est difficile."],
  pdc: ['Poids du corps', 'Charge ajoutée (lest), 0 sans lest.'],
  duree: ['Durée', 'Temps tenu, avec lest facultatif.'],
  cardio: ['Cardio', 'Durée et distance.']
};
const R = { sel: 'Pile de plaques', dis: 'Disques', lib: 'Charges libres', pou: 'Poulie', pdc: 'Poids du corps', car: 'Cardio' };
const L = [];
let G;
// id, fr, en, muscles, secondaires, résistance, mode, articulations, consignes, options
const x = (id, fr, en, mus, sec, res, mode, art, tech, o = {}) => L.push({ id, fr, en, groupe: G, mus: mus.split(' '), sec: sec ? sec.split(' ') : [], res: R[res], mode, art: art ? art.split(' ') : [], tech: tech.split(' | '), pas: o.pas || (mode === 'halteres' ? 2 : 2.5), ...o });

G = 'Pectoraux';
x('chest-press', 'Développé assis à la machine', 'Chest Press', 'chest', 'triceps deltoids', 'sel', 'total', 'epaule coude', "Règle le siège pour avoir les poignées à mi-poitrine. | Omoplates serrées contre le dossier, pieds à plat. | Pousse sans verrouiller brutalement les coudes, puis freine le retour.");
x('incline-chest-press', 'Développé incliné à la machine', 'Incline Chest Press', 'chest deltoids', 'triceps', 'dis', 'cote', 'epaule coude', "Poignées à hauteur du haut de la poitrine. | Garde le dos plaqué, sans cambrer pour finir. | Contrôle la descente jusqu'à un étirement confortable.");
x('decline-chest-press', 'Développé décliné à la machine', 'Decline Chest Press', 'chest', 'triceps deltoids', 'dis', 'cote', 'epaule coude', "Poignées au niveau du bas de la poitrine. | Épaules basses pendant toute la poussée. | Retour lent, sans laisser la charge tirer les épaules vers l'avant.");
x('pec-deck', 'Écartés à la machine', 'Pec Deck', 'chest', 'deltoids', 'sel', 'total', 'epaule', "Coudes légèrement fléchis, à hauteur d'épaules. | Rapproche les bras en serrant la poitrine une seconde. | Limite l'ouverture si l'épaule tire.");
x('developpe-couche', 'Développé couché', 'Bench Press', 'chest', 'triceps deltoids', 'lib', 'total', 'epaule coude poignet', "Compte la barre dans la charge (souvent 20 kg). | Omoplates serrées, pieds ancrés, barre au-dessus des poignets. | Descends vers le bas de la poitrine, coudes à environ 45°. | Mets les sécurités ou demande une parade sur les séries lourdes.");
x('developpe-incline', 'Développé incliné', 'Incline Bench Press', 'chest deltoids', 'triceps', 'lib', 'total', 'epaule coude poignet', "Banc incliné entre 15 et 30°. | Barre vers le haut de la poitrine. | Garde les fessiers sur le banc.");
x('developpe-halteres', 'Développé couché haltères', 'Dumbbell Bench Press', 'chest', 'triceps deltoids', 'lib', 'halteres', 'epaule coude poignet', "Note le poids d'un seul haltère. | Poignets droits, coudes légèrement rentrés. | Descends jusqu'à sentir l'étirement, sans douleur à l'épaule.");
x('ecartes-poulie', 'Écartés à la poulie', 'Cable Fly', 'chest', 'deltoids', 'pou', 'cote', 'epaule', "Note la charge d'une seule poulie. | Un pied devant, buste légèrement penché. | Ramène les mains l'une vers l'autre, coudes souples.", { uniPossible: true });

G = 'Dos';
x('lat-pulldown', 'Tirage vertical', 'Lat Pulldown', 'upper-back', 'biceps forearm', 'sel', 'total', 'epaule coude', "Cale les cuisses sous les boudins. | Tire les coudes vers les hanches, barre devant le visage. | Remonte en contrôlant, sans hausser les épaules.", { uniPossible: true });
x('seated-row', 'Tirage horizontal assis', 'Seated Row', 'upper-back', 'biceps trapezius', 'sel', 'total', 'coude', "Buste droit, poitrine ouverte. | Tire vers le nombril en serrant les omoplates. | Ne balance pas le buste pour finir.", { uniPossible: true });
x('high-row', 'Tirage haut', 'High Row', 'upper-back', 'biceps trapezius', 'dis', 'cote', 'epaule coude', "Siège réglé pour partir bras tendus. | Tire les coudes vers le bas et l'arrière. | Marque un temps en fin de course.", { uniPossible: true });
x('low-row', 'Tirage bas', 'Low Row', 'upper-back', 'biceps lower-back', 'dis', 'cote', 'coude', "Poitrine contre l'appui. | Coudes près du corps, vers les hanches. | Étire complètement le dos au retour.", { uniPossible: true });
x('t-bar-row', 'Rowing T-bar', 'T-Bar Row', 'upper-back trapezius', 'biceps lower-back', 'dis', 'total', 'lombaires coude', "Dos plat, genoux souples. | Tire vers le bas du ventre. | Choisis la version avec appui poitrine si le bas du dos fatigue.");
x('tractions', 'Tractions', 'Pull-Up', 'upper-back', 'biceps forearm', 'pdc', 'pdc', 'epaule coude', "Pars bras tendus, épaules engagées. | Monte la poitrine vers la barre, sans élan. | Ajoute un lest seulement quand la technique est stable.", { corpsEntier: true });
x('tractions-assistees', 'Tractions assistées', 'Assisted Pull-Up', 'upper-back', 'biceps forearm', 'sel', 'assist', 'epaule coude', "La charge choisie t'allège : diminue-la pour progresser. | Descends bras presque tendus. | Garde le corps gainé sur l'appui.", { corpsEntier: true });
x('rowing-halteres', 'Rowing haltère', 'Dumbbell Row', 'upper-back', 'biceps trapezius', 'lib', 'halteres', 'lombaires coude', "Une main et un genou en appui sur le banc. | Tire l'haltère vers la hanche. | Garde le bassin face au sol.", { uni: true, uniPossible: true });
x('souleve-de-terre', 'Soulevé de terre', 'Deadlift', 'gluteal hamstring lower-back', 'trapezius quadriceps forearm upper-back', 'lib', 'total', 'lombaires hanche genou', "Barre au-dessus du milieu du pied. | Dos neutre, gainage avant de tirer. | Pousse le sol, barre au contact des jambes. | Arrête la série si le dos s'arrondit.", { pas: 5 });

G = 'Biceps';
x('preacher-curl', 'Curl au pupitre', 'Preacher Curl', 'biceps', 'forearm', 'sel', 'total', 'coude poignet', "Aisselles au bord du pupitre, bras bien posés. | Monte sans décoller les coudes. | Ne tends pas brutalement le bras en bas.", { uniPossible: true });
x('curl-machine', 'Curl à la machine', 'Machine Curl', 'biceps', 'forearm', 'sel', 'total', 'coude poignet', "Aligne le coude avec l'axe de la machine. | Serre en haut une seconde. | Freine la descente.", { uniPossible: true });
x('curl-halteres', 'Curl haltères', 'Dumbbell Curl', 'biceps', 'forearm', 'lib', 'halteres', 'coude poignet', "Coudes fixes le long du corps. | Tourne la paume vers le haut en montant. | Évite l'élan du buste.", { uniPossible: true });
x('curl-marteau', 'Curl marteau', 'Hammer Curl', 'biceps forearm', '', 'lib', 'halteres', 'coude', "Paumes face à face. | Monte sans avancer les coudes. | Descente lente.", { uniPossible: true });
x('curl-poulie', 'Curl à la poulie', 'Cable Curl', 'biceps', 'forearm', 'pou', 'total', 'coude poignet', "Poulie basse, un pas en arrière. | Coudes fixes. | Garde la tension en bas du mouvement.", { uniPossible: true });

G = 'Triceps';
x('triceps-extension', 'Extension triceps à la machine', 'Triceps Extension', 'triceps', '', 'sel', 'total', 'coude', "Aligne les coudes avec l'axe. | Tends les bras complètement, sans à-coup. | Retour contrôlé.");
x('dips', 'Dips', 'Dips', 'triceps chest', 'deltoids', 'pdc', 'pdc', 'epaule coude', "Épaules basses, buste légèrement penché. | Descends jusqu'à environ 90° aux coudes. | Arrête si l'avant de l'épaule tire.", { corpsEntier: true });
x('dips-assistes', 'Dips assistés', 'Assisted Dips', 'triceps chest', 'deltoids', 'sel', 'assist', 'epaule coude', "La charge choisie t'allège : diminue-la pour progresser. | Coudes vers l'arrière. | Amplitude sans douleur à l'épaule.", { corpsEntier: true });
x('extension-poulie', 'Extension à la poulie', 'Cable Pushdown', 'triceps', '', 'pou', 'total', 'coude', "Coudes collés au corps. | Pousse jusqu'à l'extension complète. | Remonte jusqu'à l'avant-bras à l'horizontale.", { uniPossible: true });
x('extension-corde', 'Extension à la corde', 'Rope Pushdown', 'triceps', '', 'pou', 'total', 'coude', "Écarte la corde en bas du mouvement. | Épaules immobiles. | Garde les poignets neutres.");

G = 'Épaules';
x('shoulder-press', 'Développé épaules à la machine', 'Shoulder Press', 'deltoids', 'triceps', 'sel', 'total', 'epaule coude', "Poignées à hauteur des oreilles au départ. | Pousse sans cambrer. | Ne descends pas plus bas que le confort de l'épaule.");
x('developpe-militaire', 'Développé militaire', 'Overhead Press', 'deltoids', 'triceps abs', 'lib', 'total', 'epaule coude lombaires', "Fessiers et abdominaux serrés. | La barre passe près du visage. | Termine tête entre les bras.");
x('lateral-raise', 'Élévation latérale à la machine', 'Lateral Raise', 'deltoids', 'trapezius', 'sel', 'total', 'epaule', "Axe de la machine aligné avec l'épaule. | Monte jusqu'à l'horizontale. | Garde les trapèzes relâchés.");
x('reverse-pec-deck', 'Oiseau à la machine', 'Reverse Pec Deck', 'deltoids', 'trapezius upper-back', 'sel', 'total', 'epaule', "Poitrine contre le dossier. | Ouvre les bras à hauteur d'épaules. | Serre l'arrière des épaules sans élan.");
x('elevations-laterales', 'Élévations latérales', 'Dumbbell Lateral Raise', 'deltoids', 'trapezius', 'lib', 'halteres', 'epaule', "Coudes souples, mains sous les coudes. | Monte jusqu'à l'horizontale. | Charge légère, mouvement propre.", { pas: 1, uniPossible: true });
x('face-pull', 'Face pull', 'Face Pull', 'deltoids trapezius', 'upper-back', 'pou', 'total', 'epaule', "Poulie à hauteur du visage, corde. | Tire vers le front en ouvrant les coudes. | Termine pouces vers l'arrière.");

G = 'Jambes';
x('leg-press', 'Presse à cuisses', 'Leg Press', 'quadriceps gluteal', 'hamstring adductors', 'dis', 'cote', 'genou hanche', "Bassin et bas du dos plaqués au dossier. | Genoux dans l'axe des pieds. | Arrête la descente avant que le bassin s'enroule. | Ne verrouille pas les genoux.", { pas: 5, uniPossible: true });
x('squat', 'Squat barre', 'Back Squat', 'quadriceps gluteal', 'lower-back adductors', 'lib', 'total', 'genou hanche lombaires cheville', "Règle les sécurités avant de commencer. | Gaine, puis descends entre les hanches. | Genoux dans l'axe des pieds. | Remonte d'un bloc.", { pas: 5 });
x('hack-squat', 'Hack squat', 'Hack Squat', 'quadriceps gluteal', 'hamstring', 'dis', 'cote', 'genou hanche cheville', "Dos plaqué, pieds à largeur d'épaules. | Descends en gardant les talons au sol. | Remonte sans claquer les genoux.", { pas: 5 });
x('pendulum-squat', 'Squat pendulaire', 'Pendulum Squat', 'quadriceps gluteal', 'adductors', 'dis', 'cote', 'genou hanche cheville', "Épaules calées sous les boudins. | Descente lente, talons au sol. | Commence léger : le mouvement est profond.", { pas: 5 });
x('leg-extension', 'Extension des jambes', 'Leg Extension', 'quadriceps', '', 'sel', 'total', 'genou', "Genou aligné avec l'axe de la machine. | Tends sans à-coup, marque un temps en haut. | Réduis l'amplitude si le genou est sensible.", { uniPossible: true });
x('leg-curl', 'Flexion des jambes', 'Leg Curl', 'hamstring', 'calves', 'sel', 'total', 'genou', "Genou aligné avec l'axe. | Hanches plaquées. | Freine le retour sur 2 à 3 secondes.", { uniPossible: true });
x('hip-thrust', 'Hip thrust', 'Hip Thrust', 'gluteal', 'hamstring', 'dis', 'total', 'hanche', "Appui sous les omoplates, menton rentré. | Monte jusqu'à aligner buste et cuisses. | Serre les fessiers, sans cambrer.", { pas: 5 });
x('kickback', 'Extension de hanche', 'Glute Kickback', 'gluteal', 'hamstring', 'sel', 'total', 'hanche', "Bassin stable, abdominaux serrés. | Pousse le talon vers l'arrière. | N'arrondis pas et ne cambre pas le dos.", { uni: true, uniPossible: true });
x('adductor', 'Adducteurs', 'Adductor', 'adductors', '', 'sel', 'total', 'hanche', "Ouverture de départ confortable. | Serre lentement les cuisses. | Retour contrôlé, sans rebond.");
x('abductor', 'Abducteurs', 'Abductor', 'gluteal', '', 'sel', 'total', 'hanche', "Dos contre le dossier. | Ouvre en poussant avec les genoux. | Garde la tension au retour.");
x('calf-raise', 'Extension des mollets', 'Calf Raise', 'calves', '', 'sel', 'total', 'cheville', "Avant du pied sur le bord. | Monte le plus haut possible, pause. | Descends jusqu'à l'étirement.", { uniPossible: true });
x('sdt-roumain', 'Soulevé de terre roumain', 'Romanian Deadlift', 'hamstring gluteal', 'lower-back', 'lib', 'total', 'lombaires hanche', "Genoux à peine fléchis, dos plat. | Recule les hanches, barre le long des cuisses. | Arrête à l'étirement des ischios.", { pas: 5 });
x('fentes', 'Fentes haltères', 'Dumbbell Lunge', 'quadriceps gluteal', 'hamstring adductors', 'lib', 'halteres', 'genou hanche cheville', "Grand pas, buste droit. | Descends à la verticale. | Pousse dans le talon avant.", { uni: true, uniPossible: true });

G = 'Abdominaux';
x('abdominal-crunch', 'Crunch à la machine', 'Abdominal Crunch', 'abs', 'obliques', 'sel', 'total', 'lombaires', "Enroule la colonne, ne tire pas avec les bras. | Expire en fermant. | Retour lent.");
x('cable-crunch', 'Crunch à la poulie', 'Cable Crunch', 'abs', 'obliques', 'pou', 'total', 'lombaires', "À genoux, corde près des tempes. | Hanches fixes, enroule le buste. | Expire à fond en bas.");
x('gainage', 'Gainage', 'Plank', 'abs', 'obliques lower-back', 'pdc', 'duree', 'epaule', "Coudes sous les épaules. | Corps aligné, fessiers serrés. | Arrête dès que le bassin s'affaisse.");
x('releves-jambes', 'Relevés de jambes', 'Leg Raise', 'abs', 'obliques', 'pdc', 'pdc', 'hanche lombaires', "Enroule le bassin plutôt que de lancer les jambes. | Descente lente. | Plie les genoux pour faciliter.");

G = 'Cardio';
const c = (id, fr, en, mus, art, tech) => x(id, fr, en, mus, '', 'car', 'cardio', art, tech);
c('tapis', 'Tapis de course', 'Treadmill', 'quadriceps calves hamstring', 'genou cheville hanche', "Commence par 3 à 5 minutes de marche. | Foulées courtes et souples. | Utilise la clé de sécurité.");
c('velo', 'Vélo', 'Exercise Bike', 'quadriceps', 'genou', "Selle à hauteur de hanche. | Genou légèrement fléchi en bas du pédalage.");
c('rameur', 'Rameur', 'Rower', 'upper-back quadriceps', 'lombaires genou', "Ordre : jambes, buste, bras. Puis l'inverse. | Dos long, chaîne horizontale.");
c('stair-climber', "Simulateur d'escalier", 'Stair Climber', 'quadriceps gluteal calves', 'genou hanche cheville', "Pose tout le pied sur la marche. | Ne t'appuie pas sur les rampes.");
c('elliptique', 'Vélo elliptique', 'Elliptical', 'quadriceps gluteal', 'hanche', "Buste droit, talons au contact. | Pousse et tire avec les bras.");
c('air-bike', 'Air bike', 'Air Bike', 'quadriceps deltoids', 'genou epaule', "La résistance suit ta vitesse. | Répartis l'effort entre bras et jambes.");
export default L;
