/* ================= Inhalt des Plans ================= */
const DAYS = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];
const D2 = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
const MONTHS = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
const TABS = ['heute', 'woche', 'training', 'essen', 'fortschritt'];
const WEEK = [
  {kind: 'kraft', time: '16:00', mins: 45},
  {kind: 'lauf', time: '17:30', mins: 25},
  {kind: 'kraft', time: '17:30', mins: 45},
  {kind: 'ruhe'},
  {kind: 'kraft', time: '10:00', mins: 45},
  {kind: 'intervalle', time: '10:00', mins: 35},
  {kind: 'ruhe', sunday: true}
];

/* Übungen: st = Ausgangsposition, Bewegung, Endposition (zu den drei Bildern); back = Rückweg. */
const EX = {
  goblet: {
    n: 'Goblet-Kniebeuge', reps: '8–15', lo: 8, hi: 15, rest: 120, kg: 'eine Hantel', mus: 'Oberschenkel, Gesäß, Rumpf',
    cue: 'Eine Hantel vor der Brust, tief gehen, Fersen bleiben am Boden.',
    st: ['Stell dich etwas breiter als schulterbreit hin, Fußspitzen leicht nach außen. Halt die Hantel senkrecht vor der Brust, Ellbogen nah am Körper.',
      'Atme ein, spann den Bauch an und schieb die Hüfte nach hinten unten. Die Knie zeigen in Richtung der Fußspitzen.',
      'Geh so tief, wie der Rücken gerade und die Fersen am Boden bleiben. Ziel: Oberschenkel waagerecht oder tiefer.'],
    back: 'Drück dich über den ganzen Fuß wieder hoch und atme oben aus.',
    tips: ['Die Brust bleibt aufrecht, die Hantel bleibt am Körper.', 'Die Knie drücken leicht nach außen.'],
    errs: ['Fersen heben ab', 'Rücken wird unten rund', 'Knie fallen nach innen'],
    easy: 'Ohne Gewicht auf einen Stuhl absetzen und wieder aufstehen.', hard: '3 Sekunden absenken und unten 1 Sekunde halten.',
    yt: 'Goblet Squat Kurzhantel richtige Ausführung'
  },
  floorpress: {
    n: 'Bankdrücken am Boden', reps: '8–12', lo: 8, hi: 12, rest: 90, kg: 'je Hantel', mus: 'Brust, Schultern, Trizeps',
    cue: 'Rückenlage, Oberarme setzen kurz auf, dann drücken.',
    st: ['Leg dich auf den Rücken und stell die Füße auf. Die Oberarme liegen etwa 45 Grad vom Körper am Boden, die Unterarme stehen senkrecht.',
      'Zieh die Schulterblätter nach hinten unten und drück beide Hanteln gerade nach oben.',
      'Oben sind die Arme fast gestreckt, die Hanteln stehen über der Brust.'],
    back: 'Lass langsam ab, bis die Oberarme den Boden kurz berühren. Nicht abfedern.',
    tips: ['Die Handgelenke bleiben gerade über den Ellbogen.', 'So kommst du in Position: Hanteln im Sitzen auf die Oberschenkel stellen und mit ihnen nach hinten abrollen.'],
    errs: ['Ellbogen fallen auf den Boden', 'Ellbogen stehen im rechten Winkel vom Körper ab', 'Hohlkreuz beim Drücken'],
    easy: 'Leichtere Hanteln nehmen und oben kurz halten.', hard: '3 Sekunden ablassen oder einarmig drücken.',
    yt: 'Floor Press Kurzhantel Ausführung'
  },
  row1: {
    n: 'Einarmiges Rudern', reps: '8–12', lo: 8, hi: 12, rest: 90, kg: 'eine Hantel', per: 'je Seite', mus: 'Oberer Rücken, Latissimus, Bizeps',
    cue: 'Hand auf einen Stuhl stützen, Ellbogen zur Hüfte ziehen.',
    st: ['Stütz eine Hand auf einen Stuhl oder das Sofa und stell die Füße versetzt. Der Rücken ist gerade und fast waagerecht, die Hantel hängt unter der Schulter.',
      'Zieh das Schulterblatt nach hinten und führ den Ellbogen eng am Körper nach oben. Die Hantel wandert Richtung Hüfte.',
      'Oben berührt die Hantel fast die Hüfte. Halt eine Sekunde.'],
    back: 'Lass langsam ab, bis der Arm wieder lang ist. Erst alle Wiederholungen einer Seite, dann wechseln.',
    tips: ['Der Oberkörper bleibt ruhig und dreht nicht mit.', 'Nacken lang, Blick zum Boden.'],
    errs: ['Mit Schwung reißen', 'Oberkörper dreht auf', 'Schulter zieht zum Ohr'],
    easy: 'Leichtere Hantel nehmen und oben 2 Sekunden halten.', hard: '3 Sekunden ablassen.',
    yt: 'Einarmiges Kurzhantelrudern Ausführung'
  },
  rdl: {
    n: 'Rumänisches Kreuzheben', reps: '8–12', lo: 8, hi: 12, rest: 120, kg: 'je Hantel', mus: 'Beinrückseite, Gesäß, unterer Rücken',
    cue: 'Po nach hinten schieben, Rücken gerade, Dehnung hinten im Bein.',
    st: ['Steh hüftbreit, Hanteln vor den Oberschenkeln, Knie leicht gebeugt. Schultern hinten, Bauch fest.',
      'Schieb die Hüfte gerade nach hinten. Die Hanteln gleiten nah an den Beinen nach unten, der Rücken bleibt gerade.',
      'Stopp, wenn es hinten im Oberschenkel deutlich zieht, meist knapp unter dem Knie.'],
    back: 'Spann das Gesäß an und bring die Hüfte nach vorn, bis du wieder aufrecht stehst.',
    tips: ['Die Bewegung kommt aus der Hüfte, nicht aus dem Rücken.', 'Die Knie bleiben leicht gebeugt, beugen aber nicht weiter.'],
    errs: ['Runder Rücken', 'Hanteln weit weg vom Körper', 'In die Knie gehen wie bei der Kniebeuge'],
    easy: 'Ohne Gewicht üben: mit dem Po zur Wand hinter dir tippen.', hard: 'Einbeinig oder 3 Sekunden absenken.',
    yt: 'Rumänisches Kreuzheben Kurzhantel Ausführung'
  },
  press: {
    n: 'Schulterdrücken im Stehen', reps: '8–12', lo: 8, hi: 12, rest: 90, kg: 'je Hantel', mus: 'Schultern, Trizeps, Rumpf',
    cue: 'Bauch fest, kein Hohlkreuz.',
    st: ['Steh hüftbreit, Hanteln auf Schulterhöhe, Ellbogen leicht vor dem Körper. Po und Bauch sind angespannt.',
      'Drück beide Hanteln senkrecht nach oben.',
      'Oben sind die Arme gestreckt, die Hanteln stehen über den Schultern.'],
    back: 'Lass kontrolliert ab bis auf Schulterhöhe.',
    tips: ['Die Rippen bleiben unten, kein Hohlkreuz.', 'Nicht mit den Beinen nachhelfen.'],
    errs: ['Nach hinten lehnen', 'Schwung aus den Knien', 'Nur halb ablassen'],
    easy: 'Im Sitzen drücken.', hard: '3 Sekunden ablassen.',
    yt: 'Schulterdrücken Kurzhantel stehend Ausführung'
  },
  bss: {
    n: 'Bulgarische Kniebeuge', reps: '8–12', lo: 8, hi: 12, rest: 120, kg: 'je Hantel', per: 'je Bein', mus: 'Oberschenkel, Gesäß, Gleichgewicht',
    cue: 'Hinterer Fuß auf Stuhl oder Sofa, Oberkörper aufrecht.',
    st: ['Stell dich einen großen Schritt vor Stuhl oder Sofa und leg den hinteren Fußrücken ab. Die Hanteln hängen seitlich, der Oberkörper ist aufrecht.',
      'Senk dich gerade nach unten ab. Das Gewicht bleibt auf dem vorderen Bein.',
      'Unten ist der vordere Oberschenkel etwa waagerecht, das hintere Knie schwebt knapp über dem Boden.'],
    back: 'Drück dich über die vordere Ferse hoch. Erst alle Wiederholungen eines Beins, dann wechseln.',
    tips: ['Das vordere Knie zeigt in Richtung Fußspitze.', 'Schau auf einen festen Punkt, das hilft beim Gleichgewicht.'],
    errs: ['Zu nah am Stuhl, die Ferse hebt ab', 'Mit dem hinteren Bein abdrücken', 'Knie fällt nach innen'],
    easy: 'Ohne Gewicht, mit einer Hand an der Wand.', hard: '3 Sekunden absenken.',
    yt: 'Bulgarian Split Squat Kurzhantel Ausführung'
  },
  pushup: {
    n: 'Liegestütze', reps: 'so viele wie sauber gehen', lo: 8, rest: 90, bw: true, mus: 'Brust, Schultern, Trizeps, Rumpf',
    cue: 'Körper wie ein Brett, Brust bis knapp über den Boden.',
    st: ['Setz die Hände etwas weiter als schulterbreit unter die Schultern. Der Körper bildet vom Kopf bis zur Ferse eine Linie, Bauch und Po sind fest.',
      'Beug die Arme. Die Ellbogen zeigen etwa 45 Grad nach hinten.',
      'Die Brust ist knapp über dem Boden, der Körper bleibt ein Brett.'],
    back: 'Drück dich hoch, bis die Arme gestreckt sind.',
    tips: ['Die Hüfte hängt weder durch, noch streckt sie sich nach oben.', 'Blick leicht nach vorn zum Boden.'],
    errs: ['Halbe Wiederholungen', 'Ellbogen weit nach außen', 'Hohlkreuz'],
    easy: 'Hände erhöht auf Stuhl oder Sofa.', hard: 'Füße erhöht oder 3 Sekunden ablassen.',
    yt: 'Liegestütze richtige Ausführung'
  },
  row2: {
    n: 'Vorgebeugtes Rudern', reps: '8–12', lo: 8, hi: 12, rest: 90, kg: 'je Hantel', mus: 'Oberer Rücken, Latissimus, hintere Schulter',
    cue: 'Oberkörper fast waagerecht, beide Hanteln zum Bauch ziehen.',
    st: ['Beug dich wie beim Kreuzheben vor: Hüfte nach hinten, Rücken gerade, Oberkörper fast waagerecht. Die Arme hängen lang.',
      'Zieh die Schulterblätter zusammen und führ die Ellbogen nah am Körper nach hinten.',
      'Oben sind die Hanteln am Bauch. Halt eine Sekunde.'],
    back: 'Lass langsam ab, ohne dich aufzurichten.',
    tips: ['Der Oberkörper bleibt in seiner Position.', 'Der Nacken verlängert den Rücken.'],
    errs: ['Bei jeder Wiederholung aufrichten', 'Runder Rücken', 'Schwung'],
    easy: 'Die Stirn auf eine Stuhllehne stützen.', hard: '3 Sekunden ablassen.',
    yt: 'Vorgebeugtes Rudern Kurzhantel Ausführung'
  },
  hip: {
    n: 'Einbeiniges Hüftheben', reps: '10–15', lo: 10, hi: 15, rest: 90, bw: true, per: 'je Bein', mus: 'Gesäß, Beinrückseite',
    cue: 'Schultern auf dem Sofa, Hüfte oben eine Sekunde halten.',
    st: ['Lehn die Schulterblätter an die Sofakante. Ein Fuß steht fest, das Knie ist etwa rechtwinklig, das andere Bein ist angehoben.',
      'Drück dich über die Ferse hoch und heb die Hüfte.',
      'Oben bilden Oberkörper und Oberschenkel eine Linie. Spann das Gesäß eine Sekunde an.'],
    back: 'Senk die Hüfte kontrolliert ab. Erst alle Wiederholungen eines Beins, dann wechseln.',
    tips: ['Kinn leicht zur Brust, die Rippen bleiben unten.', 'Das Becken bleibt gerade und kippt nicht zur freien Seite.'],
    errs: ['Hohlkreuz am höchsten Punkt', 'Fuß steht zu weit weg', 'Schwung statt Kraft'],
    easy: 'Mit beiden Füßen am Boden.', hard: 'Eine Hantel auf die Hüfte legen.',
    yt: 'Single Leg Hip Thrust Ausführung'
  },
  lateral: {
    n: 'Seitheben', reps: '12–20', lo: 12, hi: 20, rest: 90, kg: 'je Hantel', mus: 'Seitliche Schulter',
    cue: 'Leichte Hanteln, Arme bis Schulterhöhe.',
    st: ['Steh aufrecht, Hanteln seitlich am Körper, Ellbogen leicht gebeugt.',
      'Heb die Arme seitlich an. Die Ellbogen führen, die Hände bleiben nicht höher als die Ellbogen.',
      'Auf Schulterhöhe ist Schluss. Halt kurz.'],
    back: 'Lass in 2 bis 3 Sekunden ab.',
    tips: ['Nimm leichte Hanteln.', 'Die Schultern bleiben weg von den Ohren.'],
    errs: ['Schwung aus dem Oberkörper', 'Zu schwer', 'Über Schulterhöhe reißen'],
    easy: 'Einarmig, die freie Hand an der Wand.', hard: 'Oben 2 Sekunden halten.',
    yt: 'Seitheben Kurzhantel Ausführung'
  }
};
const UNITS = {A: ['goblet', 'floorpress', 'row1', 'rdl', 'press'], B: ['bss', 'pushup', 'row2', 'hip', 'lateral'], K: ['goblet', 'pushup', 'row1']};
const UNIT_NAME = {A: 'Kraft A', B: 'Kraft B', K: 'Kurzprogramm', mini: 'Anfang gemacht'};

const STRETCH = [
  {id: 'hams', n: 'Beinrückseite', dur: '1 min je Seite', how: 'Rückenlage, ein Bein gestreckt nach oben ziehen, Handtuch um den Fuß.', parts: ['linkes Bein', 'rechtes Bein'],
    st: ['Leg dich auf den Rücken und leg ein Handtuch um einen Fuß. Das andere Bein liegt lang am Boden.', 'Streck das Bein mit dem Handtuch nach oben.', 'Zieh es sanft zu dir, bis es hinten im Oberschenkel deutlich zieht.'],
    tips: ['Das Becken und das andere Bein bleiben am Boden.', 'Ruhig weiteratmen.'], errs: ['Knie stark gebeugt', 'Mit Ruck ziehen'], end: ['Halten', 'Halt den Zug 1 Minute und atme ruhig weiter. Dann kommt das andere Bein.'], yt: 'Beinrückseite dehnen liegend Handtuch'},
  {id: 'hipflex', n: 'Hüftbeuger', dur: '1 min je Seite', how: 'Kniender Ausfallschritt, Becken nach vorn schieben, Po anspannen.', parts: ['linke Seite', 'rechte Seite'],
    st: ['Knie dich in einen Ausfallschritt, das hintere Knie liegt auf der Matte.', 'Spann den Po der hinteren Seite an und schieb das Becken nach vorn.', 'Der Oberkörper bleibt aufrecht. Es zieht vorn an der Hüfte des hinteren Beins.'],
    tips: ['Kein Hohlkreuz, der Bauch bleibt leicht angespannt.', 'Das vordere Knie bleibt über dem Fuß.'], errs: ['Ins Hohlkreuz fallen', 'Nur nach vorn lehnen, ohne das Becken zu schieben'], end: ['Halten', 'Halt die Position 1 Minute und atme ruhig weiter. Dann wechselst du die Seite.'], yt: 'Hüftbeuger dehnen kniend Ausfallschritt'},
  {id: 'squat', n: 'Tiefe Hocke', dur: '2 × 1 min', how: 'Fersen am Boden, am Türrahmen festhalten.', parts: ['erste Runde', 'zweite Runde'],
    st: ['Stell dich etwas breiter als schulterbreit vor einen Türrahmen und halt dich fest.', 'Setz dich langsam tief in die Hocke.', 'Die Fersen bleiben am Boden, die Knie zeigen nach außen, der Rücken bleibt lang.'],
    tips: ['Verlager das Gewicht leicht von einem Fuß auf den anderen.', 'Je weniger du dich festhältst, desto mehr arbeitest du.'], errs: ['Fersen heben ab', 'Knie fallen nach innen'], end: ['Halten', 'Bleib 1 Minute unten und atme ruhig weiter. Steh kurz auf, dann folgt die zweite Runde.'], yt: 'Tiefe Hocke Mobility Übung'},
  {id: 'glute', n: 'Gesäß', dur: '1 min je Seite', how: 'Rückenlage, Knöchel aufs andere Knie legen, Bein heranziehen.', parts: ['linke Seite', 'rechte Seite'],
    st: ['Leg dich auf den Rücken und stell beide Füße auf.', 'Leg einen Knöchel auf das andere Knie.', 'Greif das untere Bein mit beiden Händen und zieh es zu dir, bis es im Gesäß zieht.'],
    tips: ['Kopf und Schultern bleiben am Boden.', 'Das Knie des oberen Beins drückt leicht nach außen.'], errs: ['Kopf hebt ab', 'Mit Ruck ziehen'], end: ['Halten', 'Halt den Zug 1 Minute und atme ruhig weiter. Dann wechselst du die Seite.'], yt: 'Piriformis Dehnung liegend'},
  {id: 'tspine', n: 'Brustwirbelsäule', dur: '10 Drehungen je Seite', how: 'Seitlage, Knie angewinkelt, oberen Arm weit aufdrehen. Etwa 10 langsame Drehungen.', parts: ['linke Seite', 'rechte Seite'],
    st: ['Leg dich auf die Seite, Knie rechtwinklig übereinander, beide Arme gestreckt vor dir. Das Bild zeigt dich von oben.', 'Führ den oberen Arm in einem großen Bogen nach hinten.', 'Öffne dich so weit wie möglich, der Blick folgt der Hand.'],
    tips: ['Die Knie bleiben aufeinander liegen.', 'Langsam und ohne Schwung, etwa 10 Drehungen je Seite.'], errs: ['Knie lösen sich voneinander', 'Die Bewegung kommt nur aus der Schulter'], end: ['Zurück', 'Führ den Arm langsam wieder nach vorn. Nach 10 Drehungen wechselst du die Seite.'], yt: 'Open Book Brustwirbelsäule Mobilisation'}
];
const STRETCH_PARTS = STRETCH.flatMap(s => s.parts.map(p => ({s, p})));

const MEALS = [
  {id: 'shake', t: '07:15', n: 'Shake', d: '400 ml Milch, 50 g Haferflocken, 1 Banane, 2 TL Kakao', kcal: 590, p: 21, from: 1},
  {id: 'pause', t: '09:45', n: 'Käsebrötchen', d: 'Brötchen oder Laugenstange mit Butter und 60 g Käse', kcal: 410, p: 21, from: 3},
  {id: 'mittag', t: '14:00', n: 'Mittagessen', d: 'Warm und reichlich. Richtwert: 125 g Nudeln trocken gewogen, 1 Portion Bolognese, 20 g Parmesan', kcal: 890, p: 47, from: 1},
  {id: 'snack', t: '16:30', n: 'Kakao und Banane', d: '300 ml Kakao, 1 Banane', kcal: 350, p: 12, from: 2},
  {id: 'abend', t: '19:30', n: 'Abendessen', d: 'Richtwert: 2 Hähnchenschnitzel, 150 g Pommes, Ketchup, Apfelmus', kcal: 740, p: 38, from: 1}
];
const STAGES = [
  {t: 'Frühstück trinken', d: 'Der Shake ersetzt das kleine Frühstück.'},
  {t: 'Fester Nachmittags-Snack', d: 'Kakao und Banane, jeden Tag zur selben Zeit.'},
  {t: 'Pausenbrot und Anreichern', d: 'Käsebrötchen am Vormittag, dazu in jede warme Mahlzeit 1 EL Öl oder 30 g Käse.'}
];

/* Rezepte: Werte je Portion, gerundete Richtwerte. */
const RZ_CATS = [['tag', 'Jeden Tag'], ['warm', 'Warme Gerichte'], ['vorrat', 'Auf Vorrat']];
const RZ = [
  {id: 'shake', cat: 'tag', n: 'Kakao-Hafer-Shake', time: 3, gear: 'Thermomix oder Mixer', port: '1 großes Glas', kcal: 590, p: 21,
    zut: ['400 ml Milch', '50 g Haferflocken', '1 Banane', '2 TL Kakaopulver'],
    steps: ['Alles in den Mixtopf geben.', '30 Sekunden auf hoher Stufe mixen.', 'Sofort trinken oder im Schüttelbecher mitnehmen.'],
    tip: 'Zu dick? Mehr Milch dazu. Mit 30 g Proteinpulver kommen rund 22 g Eiweiß obendrauf, nötig ist das nicht.'},
  {id: 'kaesebroetchen', cat: 'tag', n: 'Käsebrötchen', time: 3, gear: 'ohne Gerät', port: '1 Stück', kcal: 410, p: 21,
    zut: ['1 Brötchen oder 1 Laugenstange', '10 g Butter', '60 g Käse in Scheiben'],
    steps: ['Brötchen oder Laugenstange aufschneiden und buttern.', 'Mit dem Käse belegen und einpacken.'],
    tip: 'Abends vorbereiten, dann liegt es morgens fertig im Kühlschrank. Eine Laugenstange bringt je nach Größe sogar etwas mehr Kalorien mit. Salami gehört nicht fest dazu: höchstens ein- oder zweimal pro Woche ein paar Scheiben, Käse bleibt der Standard.'},
  {id: 'kakaobanane', cat: 'tag', n: 'Kakao und Banane', time: 2, gear: 'Glas oder Mikrowelle', port: '1 Snack', kcal: 350, p: 12,
    zut: ['300 ml Milch', '3 TL Kakaopulver', '1 Banane'],
    steps: ['Kakao in die Milch rühren, kalt oder 90 Sekunden in der Mikrowelle erwärmt.', 'Die Banane dazu essen.'],
    tip: 'Das ist auch der Extra-Snack nach jedem Lauf.'},
  {id: 'nudelnbolo', cat: 'warm', n: 'Nudeln Bolognese', time: 12, gear: 'Herd', port: '1 Portion', kcal: 890, p: 47,
    zut: ['125 g Nudeln, trocken gewogen', '1 Portion Bolognese aus dem Vorrat', '20 g Parmesan'],
    steps: ['Nudeln nach Packung kochen.', 'Soße im Topf oder 2 Minuten in der Mikrowelle erwärmen.', 'Mischen und den Parmesan darüberreiben.']},
  {id: 'schnitzel', cat: 'warm', n: 'Schnitzel mit Pommes', time: 18, gear: 'Airfryer', port: '1 Portion', kcal: 740, p: 38,
    zut: ['2 panierte Hähnchenschnitzel, zusammen 200 g', '150 g Pommes, gefroren gewogen', 'Ketchup', '3 EL Apfelmus'],
    steps: ['Airfryer auf 200 Grad vorheizen.', 'Pommes 5 Minuten vorgaren, dann die Schnitzel dazulegen.', 'Weitere 10 bis 12 Minuten garen, zwischendurch einmal wenden und schütteln.', 'Mit Ketchup essen, das Apfelmus gibt es als Nachtisch.'],
    tip: 'Die Zeiten auf der Packung gelten.'},
  {id: 'bratnudeln', cat: 'warm', n: 'Gebratene Nudeln mit Ei', time: 12, gear: 'Pfanne', port: '1 Portion', kcal: 820, p: 38,
    zut: ['125 g Nudeln, trocken gewogen, oder 300 g gekochte Nudeln vom Vortag', '2 Eier', '30 g geriebener Käse', '1 EL Öl', 'Salz und Pfeffer'],
    steps: ['Nudeln kochen und abgießen oder Reste nehmen.', 'Öl in der Pfanne erhitzen und die Nudeln 3 Minuten anbraten.', 'Die Eier darüberschlagen und unter Rühren stocken lassen.', 'Käse unterheben und würzen.']},
  {id: 'reisbolo', cat: 'warm', n: 'Reis mit Bolognese', time: 15, gear: 'Topf oder Mikrowelle', port: '1 Portion', kcal: 720, p: 31,
    zut: ['100 g Reis, trocken gewogen', '1 Portion Bolognese aus dem Vorrat'],
    steps: ['Reis nach Packung kochen.', 'Soße erwärmen und über den Reis geben.'],
    tip: 'Am schnellsten geht es mit Kochbeutel-Reis.'},
  {id: 'burger', cat: 'warm', n: 'Burger mit Käse', time: 12, gear: 'Pfanne oder Airfryer', port: '1 Stück', kcal: 650, p: 43,
    zut: ['150 g Hackfleisch', '1 Burgerbrötchen', '1 Scheibe Käse, 30 g', 'Ketchup', 'Salz und Pfeffer'],
    steps: ['Hackfleisch würzen und zu einer flachen Scheibe formen, etwas größer als das Brötchen.', 'In der heißen Pfanne 3 bis 4 Minuten je Seite braten, bis das Fleisch durch ist.', 'Käse auflegen und kurz schmelzen lassen.', 'Brötchen aufschneiden, kurz anrösten und belegen.']},
  {id: 'auflauf', cat: 'warm', n: 'Nudelauflauf mit Hack und Käse', time: 25, gear: 'Ofen', port: '1 Portion', kcal: 860, p: 47,
    zut: ['100 g Nudeln, trocken gewogen', '1 Portion Bolognese aus dem Vorrat', '40 g geriebener Käse'],
    steps: ['Ofen auf 200 Grad vorheizen.', 'Nudeln 2 Minuten kürzer kochen, als auf der Packung steht.', 'Mit der Soße in einer Auflaufform mischen und den Käse darüberstreuen.', '15 Minuten backen, bis der Käse goldbraun ist.'],
    tip: 'Mach die doppelte Menge: Die zweite Portion ist das Mittagessen für morgen.'},
  {id: 'carbonara', cat: 'warm', n: 'Carbonara', time: 15, gear: 'Herd', port: '1 Portion', kcal: 910, p: 50,
    zut: ['125 g Spaghetti, trocken gewogen', '60 g Speckwürfel', '2 Eier', '30 g Parmesan', 'Pfeffer'],
    steps: ['Spaghetti kochen und eine halbe Tasse Nudelwasser aufheben.', 'Speck in der Pfanne ohne Öl knusprig braten.', 'Eier mit Parmesan und Pfeffer verquirlen.', 'Nudeln zum Speck geben, bei kleiner Hitze die Eimasse und einen Schuss Nudelwasser unterrühren, bis die Soße cremig ist.'],
    tip: 'Magst du kein weiches Ei, rühr einfach weiter, bis es ganz gestockt ist.'},
  {id: 'pfannkuchen', cat: 'warm', n: 'Pfannkuchen mit Apfelmus', time: 20, gear: 'Pfanne', port: '3 Stück', kcal: 800, p: 31,
    zut: ['100 g Mehl', '200 ml Milch', '2 Eier', '1 Prise Salz', '1 EL Öl zum Braten', '100 g Apfelmus'],
    steps: ['Mehl, Milch, Eier und Salz verquirlen und 10 Minuten stehen lassen.', 'Wenig Öl in der Pfanne erhitzen und eine Kelle Teig dünn verteilen.', 'Je Seite 1 bis 2 Minuten goldbraun braten.', 'Mit Apfelmus essen.'],
    tip: 'Im Thermomix ist der Teig in 20 Sekunden angerührt.'},
  {id: 'bratwurst', cat: 'warm', n: 'Bratwurst im Brötchen', time: 12, gear: 'Pfanne oder Airfryer', port: '2 Stück', kcal: 930, p: 37,
    zut: ['2 Bratwürste, je rund 100 g', '2 Brötchen', 'Ketchup oder Senf'],
    steps: ['Würste in der Pfanne bei mittlerer Hitze 8 bis 10 Minuten rundum braun braten, im Airfryer 10 Minuten bei 180 Grad.', 'Brötchen aufschneiden und die Würste hineinlegen.']},
  {id: 'bolognese', cat: 'vorrat', n: 'Bolognese für 8 Portionen', time: 45, gear: 'Thermomix und großer Topf', port: '8 Portionen', kcal: 370, p: 25,
    zut: ['1 kg gemischtes Hackfleisch', '1 kg passierte Tomaten', '2 Karotten', '1 Zucchini', '1 Zwiebel', '3 EL Öl', 'Salz, Pfeffer, Oregano'],
    steps: ['Karotten, Zucchini und Zwiebel im Thermomix fein zerkleinern.', 'Öl im Topf erhitzen und das Hackfleisch krümelig anbraten.', 'Gemüse dazugeben und 3 Minuten mitbraten.', 'Passierte Tomaten einrühren, würzen und 30 Minuten bei kleiner Hitze köcheln lassen.', 'In 8 Portionen teilen: 3 in den Kühlschrank, 5 ins Gefrierfach.'],
    tip: 'Das zerkleinerte Gemüse fällt in der Soße kaum auf. Gefrorene Portionen über Nacht im Kühlschrank auftauen oder direkt in der Mikrowelle erwärmen.'}
];
const SHOP = ['Haferflocken', 'Milch', 'Kakaopulver', 'Bananen', 'Nudeln', 'Reis', 'Hackfleisch, 1 kg', 'Passierte Tomaten, 1 kg', 'Karotten, Zucchini, Zwiebel', 'Käse und Parmesan', 'Butter', 'Eier', 'Brötchen oder Laugenstangen', 'Hähnchenschnitzel', 'Pommes', 'Apfelmus', 'Ketchup', 'Saft', 'Öl', 'Mehl', 'Speckwürfel', 'Bratwurst', 'Burgerbrötchen'];

const IFTHEN = [
  ['ich nach Hause komme und Training ansteht', 'ziehe ich sofort Sportsachen an'],
  ['ich keine Lust habe', 'mache ich nur das Aufwärmen und den ersten Satz'],
  ['ich nur 20 Minuten habe', 'mache ich das Kurzprogramm'],
  ['ich eine Einheit verpasst habe', 'hole ich sie am nächsten Tag nach'],
  ['ich um 21 Uhr noch nicht genug gegessen habe', 'trinke ich einen Kakao-Shake']
];
const RULES = [
  ['Aufwärmen, 5 Minuten', 'Hampelmänner, 10 Kniebeugen ohne Gewicht, Armkreisen, dann ein leichter Satz der ersten Übung.'],
  ['Gewicht finden', 'Die erste Einheit ist ein Test. Starte leicht und lege auf, bis die untere Wiederholungszahl fordernd, aber sauber ist.'],
  ['Nah ans Limit', 'Ein Satz endet, wenn noch 1 bis 3 saubere Wiederholungen möglich wären. Den letzten Satz von Liegestützen, Rudern und Seitheben ziehst du bis zur letzten sauberen Wiederholung durch.'],
  ['Pausen', '90 Sekunden zwischen den Sätzen, bei Kniebeuge und Kreuzheben bis 2 Minuten.'],
  ['Steigern', 'Schaffst du in allen Sätzen die obere Zahl, kommt beim nächsten Mal die kleinste Scheibe dazu.'],
  ['Hantel voll?', 'Dann 3 Sekunden ablassen, unten 1 Sekunde halten oder die einbeinige Variante nehmen.'],
  ['Schmerz', 'Muskelkater ist normal. Bei stechendem Schmerz brichst du die Übung ab.'],
  ['Gym als Joker', 'Erst wenn die Hanteln für Beine und Rücken zu leicht werden, ersetzt der Freitag im Gym die Heimeinheit.']
];
const EASY = [
  'Fester Auslöser: Wenn ich nach Hause komme und Training ansteht, ziehe ich sofort Sportsachen an.',
  'Fünf-Minuten-Regel: Pflicht sind nur das Aufwärmen und der erste Satz. Danach darfst du aufhören.',
  'Alles liegt bereit: Hanteln beladen, Matte ausgerollt, Sportsachen am Vorabend rausgelegt.',
  'Etwas Schönes koppeln: Eine Serie, ein Podcast oder eine Playlist gibt es nur beim Training.',
  'Zum Plan gehören 7 bis 9 Stunden Schlaf.'
];
const FIRST = [
  ['aufbau', 'Hanteln aufbauen, Einheit A leicht durchgehen', 'Gewichte finden, nichts erzwingen.'],
  ['werte', 'Startwerte notieren', 'Gewicht am Morgen, Finger-Boden-Abstand, maximale Liegestütze, das erste Foto.'],
  ['shake', 'Den Shake ausprobieren', 'Schmeckt er, steht dein Frühstück.'],
  ['essen3', 'Drei Tage aufschreiben, was du isst', 'Damit du siehst, wie weit es bis 3.000 kcal ist.'],
  ['einkauf', 'Einkaufen', 'Die Liste steht unter Essen.'],
  ['kochen', 'Am ersten Sonntag Bolognese vorkochen', 'Acht Portionen, fünf davon ins Gefrierfach.']
];
