// Modèles de programmes. Syntaxe d'un exercice : id séries×min-max @repos (secondes).
const s = (nom, txt) => ({ nom, exos: txt.trim().split(/\s*;\s*/).map(l => { const m = l.match(/^(\S+) (\d+)x(\d+)-(\d+)(?: @(\d+))?$/); if (!m) throw Error('modèle : ' + l); return { ex: m[1], series: +m[2], min: +m[3], max: +m[4], repos: +(m[5] || 90) }; }) });
const dosBi = s('Dos et biceps', 'lat-pulldown 4x8-12; seated-row 4x8-12; high-row 3x8-12; face-pull 3x12-15 @60; preacher-curl 3x8-12 @75; curl-marteau 3x10-12 @60');
const pecTri = s('Pectoraux et triceps', 'chest-press 4x6-10 @120; incline-chest-press 4x8-12; pec-deck 3x10-15 @75; elevations-laterales 3x12-15 @60; extension-corde 3x10-12 @60; triceps-extension 3x10-12 @60');
const jambes = s('Jambes', 'leg-press 4x8-12 @120; hack-squat 3x8-10 @120; leg-extension 3x10-15 @75; leg-curl 4x10-12 @75; hip-thrust 3x8-12; calf-raise 4x10-15 @60');
const push = s('Push', 'developpe-couche 4x6-10 @120; shoulder-press 3x8-12; incline-chest-press 3x8-12; elevations-laterales 3x12-15 @60; extension-poulie 3x10-12 @60');
const pull = s('Pull', 'tractions 4x5-10 @120; seated-row 4x8-12; low-row 3x8-12; reverse-pec-deck 3x12-15 @60; curl-halteres 3x8-12 @60');
const legs = s('Legs', 'squat 4x6-10 @150; sdt-roumain 3x8-10 @120; leg-press 3x10-12 @120; leg-curl 3x10-12 @75; calf-raise 4x10-15 @60');
const fbA = s('Full body A', 'leg-press 3x8-12 @120; chest-press 3x8-12; lat-pulldown 3x8-12; shoulder-press 2x10-12; leg-curl 2x10-12 @75; gainage 3x30-45 @60');
const fbB = s('Full body B', 'hip-thrust 3x8-12 @120; seated-row 3x8-12; developpe-halteres 3x8-12; leg-extension 2x10-15 @75; curl-halteres 2x10-12 @60; extension-corde 2x10-12 @60');
const up = s('Haut du corps', 'developpe-couche 4x6-10 @120; seated-row 4x8-10; shoulder-press 3x8-12; lat-pulldown 3x8-12; curl-poulie 2x10-12 @60; extension-poulie 2x10-12 @60');
const low = s('Bas du corps', 'squat 4x6-10 @150; sdt-roumain 3x8-10 @120; leg-extension 3x10-15 @75; leg-curl 3x10-12 @75; calf-raise 3x12-15 @60; cable-crunch 3x10-15 @60');
const P = (id, nom, type, desc, j) => ({ id, nom, type, desc, jours: j });
export default [
  P('historique', 'Mon split 5 jours', 'Split', "Ton programme historique. La répartition vient de toi ; les exercices sont une proposition à ajuster.", { 1: dosBi, 2: pecTri, 3: jambes, 4: dosBi, 5: pecTri }),
  P('full-body', 'Full Body', 'Full Body', 'Tout le corps à chaque séance, 3 fois par semaine.', { 1: fbA, 3: fbB, 5: fbA }),
  P('upper-lower', 'Upper / Lower', 'Upper / Lower', 'Haut et bas du corps en alternance, 4 séances.', { 1: up, 2: low, 4: up, 5: low }),
  P('ppl', 'Push / Pull / Legs', 'Push / Pull / Legs', 'Poussée, tirage, jambes, puis un rappel du haut du corps.', { 1: push, 2: pull, 3: legs, 5: push, 6: pull }),
  P('force', 'Force', 'Force', 'Peu de répétitions, repos longs, mouvements de base.', {
    1: s('Force squat', 'squat 5x3-5 @180; developpe-couche 3x5-6 @150; rowing-halteres 3x6-8 @120; gainage 3x30-60 @60'),
    3: s('Force développé', 'developpe-couche 5x3-5 @180; tractions 4x4-6 @150; developpe-militaire 3x5-6 @150; face-pull 3x12-15 @60'),
    5: s('Force terre', 'souleve-de-terre 4x3-5 @180; leg-press 3x6-8 @150; developpe-militaire 4x4-6 @150; curl-halteres 2x8-10 @75') }),
  P('endurance', 'Endurance musculaire', 'Endurance', 'Séries longues, repos courts, un peu de cardio.', {
    1: s('Circuit haut', 'chest-press 3x15-20 @45; seated-row 3x15-20 @45; lateral-raise 3x15-20 @45; extension-corde 2x15-20 @45; curl-poulie 2x15-20 @45; rameur 1x10-15 @60'),
    3: s('Circuit bas', 'leg-press 3x15-20 @60; leg-curl 3x15-20 @45; leg-extension 2x15-20 @45; calf-raise 3x15-20 @45; gainage 3x40-60 @45; velo 1x15-20 @60'),
    5: s('Circuit complet', 'hip-thrust 3x15-20 @60; lat-pulldown 3x15-20 @45; chest-press 3x15-20 @45; cable-crunch 3x15-20 @45; elliptique 1x15-20 @60') }),
  P('athletique', 'Préparation athlétique', 'Athlétique', 'Force, gainage et conditionnement dans la même semaine.', {
    1: s('Force bas et gainage', 'squat 4x4-6 @150; hip-thrust 3x6-8 @120; fentes 3x8-10; gainage 3x40-60 @60; air-bike 1x8-12 @60'),
    2: s('Force haut', 'developpe-couche 4x4-6 @150; tractions 4x5-8 @120; developpe-militaire 3x6-8 @120; face-pull 3x12-15 @60; releves-jambes 3x8-12 @60'),
    4: s('Chaîne postérieure', 'sdt-roumain 4x6-8 @120; leg-press 3x8-10 @120; rowing-halteres 3x8-10; leg-curl 3x8-12 @75; cable-crunch 3x10-15 @60'),
    5: s('Conditionnement', 'rameur 1x10-15 @60; chest-press 3x10-12 @60; lat-pulldown 3x10-12 @60; stair-climber 1x10-15 @60; gainage 3x40-60 @45') }),
  P('reprise', 'Reprise progressive', 'Reprise', "Volume faible, machines guidées, 3 à 4 répétitions de marge. À valider avec ton professionnel de santé en cas de blessure.", {
    1: s('Reprise A', 'chest-press 2x12-15; seated-row 2x12-15; leg-press 2x12-15 @120; curl-machine 2x12-15 @75; gainage 2x20-30 @60'),
    4: s('Reprise B', 'lat-pulldown 2x12-15; shoulder-press 2x12-15; hip-thrust 2x12-15 @120; extension-poulie 2x12-15 @75; velo 1x10-15 @60') })
];
