/* ---------- Übungsfiguren: zwei Posen je Übung, dazwischen wird interpoliert ----------
   Koordinaten im Feld 120 x 100 (viewBox mit Rand: -6 -8 132 110), Füße bei y = 92, Bodenlinie bei 95,5.
   h Kopf, n Schulterpunkt, p Becken; A Arme [sx,sy, ex,ey, hx,hy]; L Beine [px,py, kx,ky, fx,fy]
   d Hantel je Arm: 'h' quer, 'v' hochkant, 'o' von vorn, '' keine. front: Ansicht von vorn.
   s (optional): eigene Startpose für die Bildreihe, wenn die Animation nur das Halten zeigt; sMid 'a' nimmt Pose a als mittleres Bild. */
const POSES = {
  goblet: {
    a: {h:[60,16], n:[60,25], p:[60,50], A:[[60,27,66,38,67,28],[60,27,64,38,66,29]], L:[[60,50,61,71,62,92],[60,50,58,71,57,92]]},
    b: {h:[59,38], n:[56,47], p:[47,70], A:[[56,49,63,60,65,49],[56,49,61,60,64,50]], L:[[47,70,68,71,62,92],[47,70,65,73,57,92]]},
    d: ['v',''], dOff:[2,3], ft:[[6,0],[6,0]]
  },
  floorpress: {
    a: {h:[22,88.6], n:[31,90], p:[56,90], A:[[33,89,38,91.5,38,77],[33,89,41,91.5,41,77]], L:[[56,90,70,74,78,92],[56,90,67,75,73,92]]},
    b: {h:[22,88.6], n:[31,90], p:[56,90], A:[[33,89,36,76,37,63],[33,89,39,76,40,63]], L:[[56,90,70,74,78,92],[56,90,67,75,73,92]]},
    d: ['h',''], ft:[[6,0],[6,0]]
  },
  row1: {
    a: {h:[37,51], n:[47,55], p:[72,52], A:[[48,56,48.5,68,49,80],[46,56,36,61,27,66]], L:[[72,52,80,71,88,92],[72,52,65,72,62,92]]},
    b: {h:[37,51], n:[47,55], p:[72,52], A:[[48,56,61,48,57,61],[46,56,36,61,27,66]], L:[[72,52,80,71,88,92],[72,52,65,72,62,92]]},
    d: ['h',''], props: 'chairL', ft:[[-6,0],[-6,0]]
  },
  rdl: {
    a: {h:[58,16], n:[58,25], p:[58,50], A:[[58,27,59,40,60,52],[58,27,57,40,57,52]], L:[[58,50,59,71,60,92],[58,50,56,71,55,92]]},
    b: {h:[82,41], n:[73,44], p:[50,52], A:[[73,46,73,59,73,71],[73,46,71,59,71,71]], L:[[50,52,58,72,60,92],[50,52,55,72,55,92]]},
    d: ['h','h'], ft:[[6,0],[6,0]]
  },
  press: {
    front: true,
    a: {h:[60,17], n:[60,27], p:[60,51], A:[[52,29,43,39,43,27],[68,29,77,39,77,27]], L:[[56,51,55,72,54,92],[64,51,65,72,66,92]]},
    b: {h:[60,17], n:[60,27], p:[60,51], A:[[52,29,48,17,49,6],[68,29,72,17,71,6]], L:[[56,51,55,72,54,92],[64,51,65,72,66,92]]},
    d: ['h','h'], ft:[[-5,0],[5,0]]
  },
  bss: {
    a: {h:[58,16], n:[57,25], p:[56,50], A:[[57,27,58,40,58,52],[57,27,56,40,56,52]], L:[[56,50,63,70,62,92],[56,50,44,69,28,67]]},
    b: {h:[52,34], n:[51,43], p:[48,68], A:[[51,45,52,58,52,70],[51,45,50,58,50,70]], L:[[48,68,68,72,62,92],[48,68,40,86,28,67]]},
    d: ['h','h'], props: 'stool', ft:[[6,0],null]
  },
  pushup: {
    a: {h:[85,63], n:[76,68], p:[53,77], A:[[76,69,75,80,74,92],[76,69,77,80,77,92]], L:[[53,77,35,84,16,90],[53,77,35,84,16,90]]},
    b: {h:[89,73], n:[80,77], p:[56,82], A:[[80,78,68,82,74,92],[80,78,70,83,77,92]], L:[[56,82,36,86,16,90],[56,82,36,86,16,90]]},
    d: ['','']
  },
  row2: {
    a: {h:[82,41], n:[73,44], p:[50,52], A:[[73,46,73,59,73,71],[73,46,71,59,71,71]], L:[[50,52,58,72,60,92],[50,52,55,72,55,92]]},
    b: {h:[82,41], n:[73,44], p:[50,52], A:[[73,46,62,40,64,52],[73,46,60,41,62,53]], L:[[50,52,58,72,60,92],[50,52,55,72,55,92]]},
    d: ['h','h'], ft:[[6,0],[6,0]]
  },
  hip: {
    a: {h:[21,63], n:[30,68], p:[47,85], A:[[30,69,22,70,13,67],[30,69,22,70,13,67]], L:[[47,85,64,73,72,92],[47,85,58,68,77,62]]},
    b: {h:[21,63], n:[30,68], p:[53,70], A:[[30,69,22,70,13,67],[30,69,22,70,13,67]], L:[[53,70,74,71,72,92],[53,70,63,52,83,50]]},
    d: ['',''], props: 'sofa', ft:[[6,0],null]
  },
  lateral: {
    front: true,
    a: {h:[60,17], n:[60,27], p:[60,51], A:[[52,29,49,42,49,54],[68,29,71,42,71,54]], L:[[56,51,55,72,54,92],[64,51,65,72,66,92]]},
    b: {h:[60,17], n:[60,27], p:[60,51], A:[[52,29,39,30,27,31],[68,29,81,30,93,31]], L:[[56,51,55,72,54,92],[64,51,65,72,66,92]]},
    d: ['o','o'], ft:[[-5,0],[5,0]]
  },
  hams: {
    a: {h:[20,88.6], n:[29,90], p:[54,90], A:[[30,89,41,87,48,74],[30,89,41,87,48,74]], L:[[54,90,63,71,72,52],[54,90,75,90.5,96,91]]},
    b: {h:[20,88.6], n:[29,90], p:[54,90], A:[[30,89,40,86,44,72],[30,89,40,86,44,72]], L:[[54,90,55,69,56,48],[54,90,75,90.5,96,91]]},
    d: ['',''], towel: true
  },
  hipflex: {
    a: {h:[62,38], n:[62,47], p:[62,72], A:[[62,49,69,60,64,70],[62,49,69,60,64,70]], L:[[62,72,82,71,84,92],[62,72,56,91,35,89]]},
    b: {h:[67,39], n:[67,48], p:[67,73], A:[[67,50,74,61,69,71],[67,50,74,61,69,71]], L:[[67,73,87,72,84,92],[67,73,56,91,35,89]]},
    d: ['',''], ft:[[6,0],null]
  },
  squat: {
    a: {h:[63,49], n:[60,58], p:[48,80], A:[[60,59,72,56,84,53],[60,59,72,57,84,55]], L:[[48,80,67,71,62,92],[48,80,64,73,58,92]]},
    b: {h:[62,52], n:[59,61], p:[47,83], A:[[59,62,71.5,58,84,54],[59,62,71.5,59,84,56]], L:[[47,83,66,73,62,92],[47,83,63,75,58,92]]},
    s: {h:[66,17], n:[65,26], p:[63,51], A:[[65,28,75,36,85,41],[65,28,75,37,85,43]], L:[[63,51,63,72,62,92],[63,51,60,72,58,92]]},
    d: ['',''], props: 'frame', ft:[[6,0],[6,0]]
  },
  glute: {
    a: {h:[20,88.6], n:[29,90], p:[54,90], A:[[30,89,42,82,53,75],[30,89,42,82,53,75]], L:[[54,90,72,79,58,70],[54,90,58,70,79,71]]},
    b: {h:[20,88.6], n:[29,90], p:[54,90], A:[[30,89,40,80,48,72],[30,89,40,80,48,72]], L:[[54,90,67,76,52,68],[54,90,52,69,73,66]]},
    s: {h:[20,88.6], n:[29,90], p:[54,90], A:[[30,89,41,90.5,52,91],[30,89,41,90.5,52,91]], L:[[54,90,68,73,79,92],[54,90,65,74,74,92]]},
    sMid: 'a', d: ['','']
  },
  tspine: {
    top: true,
    a: {h:[30,52], n:[39,52], p:[64,52], A:[[39,52,42,40,45,28],[39,52,39,40,39,28]], L:[[64,52,72,34,92,36],[64,52,72,34,92,36]]},
    b: {h:[30,52], n:[39,52], p:[64,52], A:[[39,52,39,64,39,76],[39,52,39,40,39,28]], L:[[64,52,72,34,92,36],[64,52,72,34,92,36]]},
    d: ['',''], props: 'mat'
  }
};

const PROPS = {
  chairL: '<rect x="8" y="68" width="26" height="4" rx="2"/><path d="M12 73V94M30 73V94"/>',
  stool: '<rect x="12" y="68" width="26" height="4" rx="2"/><path d="M16 73V94M34 73V94"/>',
  sofa: '<path class="f-solid" d="M-6 95.5V50Q-6 46 -2 46H9Q13 46 13 50V70H30Q34 70 34 74V95.5Z"/>',
  frame: '<rect x="86" y="-8" width="5" height="103.5"/>',
  mat: '<rect class="f-mat" x="8" y="14" width="104" height="72" rx="7"/>'
};

const lerp = (a, b, t) => a + (b - a) * t;
const mix = (A, B, t) => A.map((v, i) => Array.isArray(v) ? mix(v, B[i], t) : lerp(v, B[i], t));
const r1 = v => Math.round(v * 10) / 10;

const mixPose = (a, b, t) => ({h: mix(a.h, b.h, t), n: mix(a.n, b.n, t), p: mix(a.p, b.p, t), A: mix(a.A, b.A, t), L: mix(a.L, b.L, t)});
function poseAt(id, t) {
  const P = POSES[id];
  return mixPose(P.a, P.b, t);
}
/* Bild j (0, 1, 2) der Bildreihe: Start, Mitte, Ende. */
function seriesPose(id, j) {
  const P = POSES[id];
  if (!P.s) return poseAt(id, j / 2);
  if (j === 0) return P.s;
  if (j === 2) return P.b;
  return P.sMid === 'a' ? P.a : mixPose(P.s, P.b, 0.5);
}

function limb(c, cls) {
  return `<polyline class="${cls}" points="${r1(c[0])},${r1(c[1])} ${r1(c[2])},${r1(c[3])} ${r1(c[4])},${r1(c[5])}"/>`;
}

function dumbbell(kind, x, y, off) {
  if (!kind) return '';
  if (kind === 'o') return `<circle class="f-db" cx="${r1(x)}" cy="${r1(y)}" r="4.6"/>`;
  const dx = kind === 'h' ? 6.5 : 0, dy = kind === 'v' ? 6.5 : 0;
  const ox = off ? off[0] : 0, oy = off ? off[1] : 0;
  const cx = x + ox, cy = y + oy;
  return `<path class="f-bar" d="M${r1(cx - dx)} ${r1(cy - dy)}L${r1(cx + dx)} ${r1(cy + dy)}"/>` +
    `<circle class="f-db" cx="${r1(cx - dx)}" cy="${r1(cy - dy)}" r="3.4"/><circle class="f-db" cx="${r1(cx + dx)}" cy="${r1(cy + dy)}" r="3.4"/>`;
}

/* Liefert das Innere eines <svg viewBox="-6 -8 132 110">; ghost zeichnet die Startpose blass darunter; pose ersetzt die berechnete Pose. */
function figInner(id, t, ghost, pose) {
  const P = POSES[id];
  if (!P) return '';
  const body = (q, cls) => {
    const far = P.front || P.top ? '' : ' f-far';
    let s = '';
    const foot = (j, c) => (P.ft && P.ft[j] ? `<path class="${c}" d="M${r1(q.L[j][4])} ${r1(q.L[j][5])}l${P.ft[j][0]} ${P.ft[j][1]}"/>` : '');
    s += limb(q.L[1], 'f-limb' + far) + foot(1, 'f-limb' + far) + limb(q.A[1], 'f-limb' + far);
    if (cls === 'f-now') s += dumbbell(P.d[1], q.A[1][4], q.A[1][5], P.dOff);
    s += `<path class="f-torso" d="M${r1(q.n[0])} ${r1(q.n[1])}L${r1(q.p[0])} ${r1(q.p[1])}"/>`;
    s += limb(q.L[0], 'f-limb') + foot(0, 'f-limb') + limb(q.A[0], 'f-limb');
    s += `<circle class="f-head" cx="${r1(q.h[0])}" cy="${r1(q.h[1])}" r="6.4"/>`;
    if (cls === 'f-now') s += dumbbell(P.d[0], q.A[0][4], q.A[0][5], P.dOff);
    if (cls === 'f-now' && P.towel) s += `<path class="f-towel" d="M${r1(q.A[0][4])} ${r1(q.A[0][5])}L${r1(q.L[0][4])} ${r1(q.L[0][5])}"/>`;
    return `<g class="${cls}">${s}</g>`;
  };
  let out = '';
  if (!P.top) out += '<path class="f-floor" d="M-400 95.5H520"/>';
  if (P.props && PROPS[P.props]) out += `<g class="f-prop">${PROPS[P.props]}</g>`;
  if (ghost) out += body(poseAt(id, 0), 'f-ghost');
  out += body(pose || poseAt(id, t), 'f-now');
  return out;
}

/* Kleinster Ausschnitt [x, y, Breite, Höhe], in den beide Posen einer Übung samt Hantel und Möbel passen. */
function figBox(id) {
  const P = POSES[id];
  if (!P) return [-6, -8, 132, 110];
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  const add = (x, y, r) => { x0 = Math.min(x0, x - r); x1 = Math.max(x1, x + r); y0 = Math.min(y0, y - r); y1 = Math.max(y1, y + r); };
  const ox = P.dOff ? P.dOff[0] : 0, oy = P.dOff ? P.dOff[1] : 0;
  for (const q of (P.s ? [P.a, P.b, P.s] : [P.a, P.b])) {
    add(q.h[0], q.h[1], 8.5);
    add(q.n[0], q.n[1], 5.5);
    add(q.p[0], q.p[1], 5.5);
    q.A.forEach((c, j) => {
      for (let i = 0; i < 6; i += 2) add(c[i], c[i + 1], 4.5);
      if (P.d[j]) add(c[4] + ox, c[5] + oy, P.d[j] === 'o' ? 6.5 : 11.5);
    });
    q.L.forEach((c, j) => {
      for (let i = 0; i < 6; i += 2) add(c[i], c[i + 1], 4.5);
      if (P.ft && P.ft[j]) add(c[4] + P.ft[j][0], c[5] + P.ft[j][1], 4.5);
    });
  }
  const prop = {chairL: [6, 66, 36, 95], stool: [10, 66, 40, 95], sofa: [-3, 44, 36, 95], frame: [84, y0, 94, y1], mat: [5, 11, 115, 89]}[P.props];
  if (prop) { add(prop[0], prop[1], 0); add(prop[2], prop[3], 0); }
  if (!P.top) y1 = Math.max(y1, 98.5);
  return [x0, y0, x1 - x0, y1 - y0].map(r1);
}

