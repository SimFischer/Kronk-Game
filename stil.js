// Kleiderschrank: Namen und Preise der Accessoires, dazu die Nicknames. Wie alles aussieht, steht in figur.js. Ein Stil ist eine Liste aus sechs Nummern.
// Farben: [Name, Sterne, Farbton oder 'gold', 'silber', 'haut:…' (oberflaechen.js), Zweitfarbe, Schildfarbe]
// [Name, Sterne, Farbe oder Kennung]. Neue Teile nur hinten anhängen, sonst wechseln gespeicherte Figuren ihr Aussehen
export const SCHRANK = [
  ['Farbe', [['Original', 0, 0x2b2a31, 0xffd02e], ['Orange', 0, 0xff7a1a, 0xffd02e], ['Pink', 0, 0xff5d9a, 0xffe14d], ['Türkis', 0, 0x1fc4bd, 0xfff27a], ['Grün', 0, 0x35c987, 0xd8ff6a], ['Lila', 10, 0x8450e6, 0xffa0e0], ['Rot', 25, 0xe8344e, 0xffffff], ['Himmelblau', 45, 0x2f9df0, 0xffffff], ['Nachtblau', 110, 0x2b3264, 0x6fe3ff], ['Gelb', 4, 0xffc81f, 0xff7a1a], ['Minze', 18, 0x8fe8c4, 0xff7fa8], ['Flieder', 33, 0xc7a6ff, 0xffffff], ['Schneeweiß', 60, 0xf4f7ff, 0x2f9df0], ['Echtgold', 220, 'gold', 0xffc81f],
    ['Silber', 130, 'silber', 0x2f9df0, 0x66728c], ['Tiger', 4, 'haut:tiger', 0xff8a2b, 0xd95a00], ['Lava', 55, 'haut:lava', 0xff6a1a, 0xd8350a], ['Eis­kristall', 80, 'haut:eis', 0x8fe0ff, 0x2f86c9], ['Drachen­haut', 100, 'haut:drache', 0xffc81f, 0x0c7f4c], ['Chamä­leon', 145, 'haut:chamaeleon', 0xff7ad9, 0x9a3fd0], ['Galaxie', 170, 'haut:galaxie', 0xff7ad9, 0x5a2fb0], ['Neon', 200, 'haut:neon', 0x00d9ff, 0xc4127e]]],
  ['Muster', [['Ohne', 0], ['Punkte', 6], ['Streifen', 30], ['Sterne', 70], ['Bunter Bauch', 2], ['Zickzack', 20], ['Karo', 40], ['Farb­verlauf', 52], ['Kuh­flecken', 85], ['Galaxie', 170], ['Regenbogen', 120]]],
  ['Hut', [['Schopf', 0], ['Kappe', 3], ['Partyhut', 15], ['Zylinder', 40], ['Zauberhut', 65], ['Pilzhut', 90], ['Krone', 180], ['Goldener Zylinder', Infinity], ['Katzen­ohren', 8], ['Kopfhörer', 28], ['Kochmütze', 22], ['Propeller­mütze', 50], ['Wikinger­helm', 105], ['Einhorn', 140], ['Blumen­kranz', 35], ['Bommel­mütze', 14], ['Cowboy­hut', 31], ['Doktor­hut', 72], ['Piraten­hut', 112], ['Bade­ente', 46], ['Ritter­helm', 190]]],
  ['Brille', [['Ohne', 0], ['Runde Brille', 8], ['Sonnen­brille', 35], ['Sternbrille', 80], ['Herzbrille', 48], ['Pixelbrille', 100], ['Skibrille', 130], ['Eckige Brille', 5], ['Piloten­brille', 24], ['3D-Brille', 17], ['Schwimm­brille', 29], ['Katzen­brille', 38], ['Blumen­brille', 54], ['Helden­maske', 62], ['Augen­klappe', 44], ['Monokel', 78], ['Rollo­brille', 92], ['Taucher­brille', 108], ['Flieger­brille', 135], ['Spiral­brille', 155], ['Laser­visier', 280]]],
  ['Rücken', [['Ohne', 0], ['Helden­umhang', 20], ['Sternen­umhang', 55], ['Regenbogen­umhang', 115], ['Königs­mantel', 200], ['Schmetter­ling', 95], ['Ranzen', 12], ['Raketen­rucksack', 150], ['Drachen­flügel', 160], ['Bienen­flügel', 27], ['Schwanen­flügel', 175], ['Schild­kröten­panzer', 36], ['Aufzieh­schlüssel', 66], ['Luft­ballons', 16], ['Bunt­stifte', 9], ['Gitarre', 74], ['Surf­brett', 48], ['Tauch­flaschen', 98], ['Teddy-Ruck­sack', 57], ['Pfauen­rad', 210], ['Galaxie-Umhang', 250]]],
  ['Jubel', [['Drehung', 0], ['Salto', 12], ['Hampel­mann', 50], ['Rakete', 100], ['Kopf­kreisel', 75], ['Tanz', 25], ['Verbeu­gung', 6], ['Flatter­flug', 18], ['Wackel­pudding', 32], ['Moonwalk', 42], ['Roboter', 58], ['Bauch­rutscher', 68], ['Break­dance', 88], ['Riesen­kronk', 125], ['Looping', 145]]]
];
export const GOLDHUT = 7;
// Nicht mehr im Schrank, weil sie anderen zu ähnlich sahen. Wer so etwas trägt, bekommt den Ersatz. Die Nummern bleiben vergeben
const RAUS = { 0: { 3: 4, 9: 1, 10: 4, 11: 2 }, 1: { 9: 0 } };
export const imSchrank = (art, nr) => RAUS[art]?.[nr] === undefined;
export const erneuere = s => { const n = s.map((x, i) => RAUS[i]?.[x] ?? x); if (s[1] === 9) n[0] = SCHRANK[0][1].findIndex(x => x[0] === 'Galaxie'); return n; }; // aus dem Muster Galaxie wurde eine Farbe
export const hatMuster = s => String(SCHRANK[0][1][s[0]][2]).startsWith('haut:');
export const offen = (art, nr, ich) => art === 2 && nr === GOLDHUT ? !!ich.gold : ich.sterne >= SCHRANK[art][1][nr][1];
// Alles, was Sterne kostet, in der Reihenfolge des Freischaltens
export const LEISTE = SCHRANK.flatMap(([, teile], art) => teile.map(([name, ab], nr) => ({ art, nr, name: art === 0 ? `Farbe ${name}` : art === 1 ? `Muster ${name}` : art === 5 ? `Jubel ${name}` : name, ab }))).filter(x => x.ab > 0 && x.ab < Infinity && imSchrank(x.art, x.nr)).sort((a, b) => a.ab - b.ab);
export const pruefeStil = s => SCHRANK.map(([, teile], i) => Number.isInteger(s?.[i]) && teile[s[i]] ? s[i] : 0);

// Nicknames aus zwei Wortlisten: kein freier Text, also keine echten Namen und keine Beleidigungen
const VORN = ['Blitz', 'Turbo', 'Wirbel', 'Donner', 'Sonnen', 'Mond', 'Sternen', 'Wolken', 'Feuer', 'Eis', 'Gold', 'Silber', 'Pixel', 'Zauber', 'Rätsel', 'Sprint', 'Konfetti', 'Nebel', 'Gipfel', 'Wellen', 'Funken', 'Sturm', 'Raketen', 'Dschungel'];
const HINTEN = ['Otter', 'Fuchs', 'Panda', 'Dachs', 'Luchs', 'Igel', 'Falke', 'Hai', 'Koala', 'Pinguin', 'Tiger', 'Biber', 'Delfin', 'Eule', 'Gecko', 'Krake', 'Lama', 'Marder', 'Puma', 'Rabe', 'Waschbär', 'Hamster', 'Yeti', 'Drache'];
export const WORTE = [VORN, HINTEN];
export const nickname = s => `${VORN[s.a] || VORN[0]}-${HINTEN[s.b] || HINTEN[0]}`;
export const wuerfle = () => ({ a: Math.floor(Math.random() * VORN.length), b: Math.floor(Math.random() * HINTEN.length) });
