window.validMoves = typeof getStrictLegalMoves === "function" ? getStrictLegalMoves : (typeof validMoves === "function" ? validMoves : null);
const SVG_PIECES = {
  wK: '<svg class="piece-svg" viewBox="0 0 45 45"><g fill="#fff" stroke="#111" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M22.5 11.63V6M20 8h5"/><path d="M22.5 25s4.5-7.5 3-10.5c0 0-1-2.5-3-2.5s-3 2.5-3 2.5c-1.5 3 3 10.5 3 10.5"/><path d="M11.5 37c5.5 3.5 15.5 3.5 21 0v-7s9-4.5 6-10.5c-4-6.5-13.5-3.5-16 4V27v-3.5c-3.5-7.5-13-10.5-16-4-3 6 5 10 5 10V37z"/><path d="M11.5 30c5.5-3 15.5-3 21 0m-21 3.5c5.5-3 15.5-3 21 0m-21 3.5c5.5-3 15.5-3 21 0"/></g></svg>',
  wQ: '<svg class="piece-svg" viewBox="0 0 45 45"><g fill="#fff" stroke="#111" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="12" r="2.2"/><circle cx="14" cy="9" r="2.2"/><circle cx="22.5" cy="8" r="2.2"/><circle cx="31" cy="9" r="2.2"/><circle cx="39" cy="12" r="2.2"/><path d="M9 26c8.5-1.5 21-1.5 27 0l2-12-7 11V11l-5.5 13.5-3-15-3 15-5.5-14V25L7 14l2 12z"/><path d="M9 26c0 2 1.5 2 2.5 4 1 1.5 1 1 .5 3.5-1.5 1-1.5 2.5-1.5 2.5-1.5 1.5.5 2.5.5 2.5 6.5 1 16.5 1 23 0 0 0 1.5-1 0-2.5 0 0 .5-1.5-1-2.5-.5-2.5-.5-2 .5-3.5 1-2 2.5-2 2.5-4-8.5-1.5-18.5-1.5-27 0z"/></g></svg>',
  wR: '<svg class="piece-svg" viewBox="0 0 45 45"><g fill="#fff" stroke="#111" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 39h27v-3H9v3zM12 36v-4h21v4H12zM11 14V9h4v2h5V9h5v2h5V9h4v5"/><path d="M34 14l-3 3H14l-3-3"/><path d="M31 17v12.5H14V17"/><path d="M31 29.5l1.5 2.5h-20l1.5-2.5"/></g></svg>',
  wB: '<svg class="piece-svg" viewBox="0 0 45 45"><g fill="#fff" stroke="#111" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 36c3.39-.97 10.11.43 13.5-2 3.39 2.43 10.11 1.03 13.5 2 0 0 1.65.54 3 2-.68.97-1.65.99-3 .5-3.39-.97-10.11.46-13.5-1-3.39 1.46-10.11.03-13.5 1-1.35.49-2.32.47-3-.5 1.35-1.46 3-2 3-2z"/><path d="M15 32c2.5 2.5 12.5 2.5 15 0 .5-1.5 0-2 0-2 0-2.5-2.5-4-2.5-4 5.5-1.5 6-11.5-5-15.5-11 4-10.5 14-5 15.5 0 0-2.5 1.5-2.5 4 0 0-.5.5 0 2z"/><circle cx="22.5" cy="8" r="2.2"/><path d="M17.5 26h10M15 30h15m-7.5-14.5v5M20 18h5"/></g></svg>',
  wN: '<svg class="piece-svg" viewBox="0 0 45 45"><g fill="#fff" stroke="#111" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10c10.5 1 16.5 8 16 29H15c0-9 10-6.5 8-21"/><path d="M24 18c.38 2.91-5.55 7.37-8 9-3 2-2.82 4.34-5 4-1.042-.94 1.41-3.04 0-3-1 0 .19 1.23-1 2-1 0-4.003 1-4-4 0-2 6-12 6-12s1.89-1.9 2-3.5c-.73-.994-.5-2-.5-3 1-1 3 2.5 3 2.5h2s.78-1.992 2.5-3c1 0 1 3 1 3"/><circle cx="14.5" cy="15.5" r="1" fill="#111"/></g></svg>',
  wP: '<svg class="piece-svg" viewBox="0 0 45 45"><path d="M22.5 9c-2.21 0-4 1.79-4 4 0 .89.29 1.71.78 2.38C17.33 16.5 16 18.59 16 21c0 2.03.94 3.84 2.41 5.03-3 1.06-7.41 5.55-7.41 13.47h23c0-7.92-4.41-12.41-7.41-13.47 1.47-1.19 2.41-3 2.41-5.03 0-2.41-1.33-4.5-3.28-5.62.49-.67.78-1.49.78-2.38 0-2.21-1.79-4-4-4z" fill="#fff" stroke="#111" stroke-width="1.8" stroke-linecap="round"/></svg>',
  bK: '<svg class="piece-svg" viewBox="0 0 45 45"><g fill="#18191c" stroke="#111" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M22.5 11.63V6M20 8h5"/><path d="M22.5 25s4.5-7.5 3-10.5c0 0-1-2.5-3-2.5s-3 2.5-3 2.5c-1.5 3 3 10.5 3 10.5"/><path d="M11.5 37c5.5 3.5 15.5 3.5 21 0v-7s9-4.5 6-10.5c-4-6.5-13.5-3.5-16 4V27v-3.5c-3.5-7.5-13-10.5-16-4-3 6 5 10 5 10V37z"/><path d="M11.5 30c5.5-3 15.5-3 21 0m-21 3.5c5.5-3 15.5-3 21 0m-21 3.5c5.5-3 15.5-3 21 0" stroke="#e5e7eb" stroke-width="1.2"/></g></svg>',
  bQ: '<svg class="piece-svg" viewBox="0 0 45 45"><g fill="#18191c" stroke="#111" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="12" r="2.2"/><circle cx="14" cy="9" r="2.2"/><circle cx="22.5" cy="8" r="2.2"/><circle cx="31" cy="9" r="2.2"/><circle cx="39" cy="12" r="2.2"/><path d="M9 26c8.5-1.5 21-1.5 27 0l2-12-7 11V11l-5.5 13.5-3-15-3 15-5.5-14V25L7 14l2 12z"/><path d="M9 26c0 2 1.5 2 2.5 4 1 1.5 1 1 .5 3.5-1.5 1-1.5 2.5-1.5 2.5-1.5 1.5.5 2.5.5 2.5 6.5 1 16.5 1 23 0 0 0 1.5-1 0-2.5 0 0 .5-1.5-1-2.5-.5-2.5-.5-2 .5-3.5 1-2 2.5-2 2.5-4-8.5-1.5-18.5-1.5-27 0z"/><path d="M11.5 30c3.5-1 18.5-1 22 0M12 33.5c6-1 15-1 21 0" stroke="#e5e7eb" stroke-width="1.2"/></g></svg>',
  bR: '<svg class="piece-svg" viewBox="0 0 45 45"><g fill="#18191c" stroke="#111" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 39h27v-3H9v3zM12.5 32l1.5-2.5h17l1.5 2.5h-20zM12 36v-4h21v4H12z"/><path d="M14 29.5v-13h17v13H14z"/><path d="M14 16.5L11 14h23l-3 2.5H14zM11 14V9h4v2h5V9h5v2h5V9h4v5H11z"/><path d="M12 35.5h21M13 31.5h19M14 29.5h17M14 16.5h17M11 14h23" stroke="#e5e7eb" stroke-width="1.1"/></g></svg>',
  bB: '<svg class="piece-svg" viewBox="0 0 45 45"><g fill="#18191c" stroke="#111" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 36c3.39-.97 10.11.43 13.5-2 3.39 2.43 10.11 1.03 13.5 2 0 0 1.65.54 3 2-.68.97-1.65.99-3 .5-3.39-.97-10.11.46-13.5-1-3.39 1.46-10.11.03-13.5 1-1.35.49-2.32.47-3-.5 1.35-1.46 3-2 3-2z"/><path d="M15 32c2.5 2.5 12.5 2.5 15 0 .5-1.5 0-2 0-2 0-2.5-2.5-4-2.5-4 5.5-1.5 6-11.5-5-15.5-11 4-10.5 14-5 15.5 0 0-2.5 1.5-2.5 4 0 0-.5.5 0 2z"/><circle cx="22.5" cy="8" r="2.2"/><path d="M17.5 26h10M15 30h15m-7.5-14.5v5M20 18h5" stroke="#e5e7eb" stroke-width="1.3"/></g></svg>',
  bN: '<svg class="piece-svg" viewBox="0 0 45 45"><g fill="#18191c" stroke="#111" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10c10.5 1 16.5 8 16 29H15c0-9 10-6.5 8-21"/><path d="M24 18c.38 2.91-5.55 7.37-8 9-3 2-2.82 4.34-5 4-1.042-.94 1.41-3.04 0-3-1 0 .19 1.23-1 2-1 0-4.003 1-4-4 0-2 6-12 6-12s1.89-1.9 2-3.5c-.73-.994-.5-2-.5-3 1-1 3 2.5 3 2.5h2s.78-1.992 2.5-3c1 0 1 3 1 3"/><circle cx="14.5" cy="15.5" r="1" fill="#e5e7eb" stroke="#e5e7eb"/></g></svg>',
  bP: '<svg class="piece-svg" viewBox="0 0 45 45"><path d="M22.5 9c-2.21 0-4 1.79-4 4 0 .89.29 1.71.78 2.38C17.33 16.5 16 18.59 16 21c0 2.03.94 3.84 2.41 5.03-3 1.06-7.41 5.55-7.41 13.47h23c0-7.92-4.41-12.41-7.41-13.47 1.47-1.19 2.41-3 2.41-5.03 0-2.41-1.33-4.5-3.28-5.62.49-.67.78-1.49.78-2.38 0-2.21-1.79-4-4-4z" fill="#18191c" stroke="#111" stroke-width="1.8" stroke-linecap="round"/></svg>'
};

const V2Audio = {
  ctx: null,
  play(type) {
    try {
      if (!this.ctx) this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      const o = this.ctx.createOscillator(), g = this.ctx.createGain();
      o.connect(g); g.connect(this.ctx.destination);
      const now = this.ctx.currentTime;
      o.type = type === "capture" ? "triangle" : "sine";
      o.frequency.setValueAtTime(type === "check" ? 560 : (type === "capture" ? 190 : 290), now);
      o.frequency.exponentialRampToValueAtTime(type === "check" ? 720 : 85, now + 0.08);
      g.gain.setValueAtTime(0.18, now); g.gain.exponentialRampToValueAtTime(0.01, now + 0.08);
      o.start(now); o.stop(now + 0.08);
    } catch (e) {}
  }
};

const ACADEMY_LESSONS = [
  {
    level: "🟢 Рівень 1 · Новачок (З нуля)",
    title: "Урок 1: Лінійний мат турою",
    desc: "Тура ходить по прямих лініях. Заведи туру на останній ряд, щоб поставити мат чорному королю.",
    goal: "Постав мат у 1 хід турою (a1 → a8).",
    fromR: 7, fromC: 0, toR: 0, toC: 0,
    rows: ["......k.",".....ppp","........","........","........","........",".....PPP","R.....K."]
  },
  {
    level: "🟢 Рівень 1 · Новачок (З нуля)",
    title: "Урок 2: Удар по слабкому пункту f7",
    desc: "На старті пішак f7 захищений лише королем. Ферзь за підтримки слона c4 ставить мат.",
    goal: "Забери ферзем пішак f7 (h5 → f7).",
    fromR: 3, fromC: 7, toR: 1, toC: 5,
    rows: ["r.bqkbnr","pppp.ppp","..n.....","....p..Q","..B.P...","........","PPPP.PPP","RNB.K.NR"]
  },
  {
    level: "🟡 Рівень 2 · Любитель (Тактика)",
    title: "Урок 3: Кінська вилка на короля і туру",
    desc: "Кінь перестрибує через фігури і може атакувати дві цілі одночасно.",
    goal: "Стрибни конем з e5 на c7 (подвійний удар на короля і туру)!",
    fromR: 3, fromC: 4, toR: 1, toC: 2,
    rows: ["r...k...","pp.ppppp","........","....N...","........","........","PPPPPPPP","R...K..R"]
  },
  {
    level: "🟡 Рівень 2 · Любитель (Тактика)",
    title: "Урок 4: Спертий мат конем",
    desc: "Коли король заблокований власними фігурами в кутку, кінь оголошує невідворотний мат.",
    goal: "Постав мат конем з h6 на f7.",
    fromR: 2, fromC: 7, toR: 1, toC: 5,
    rows: ["......rk","......pp",".......N","........","........","........",".....PPP","......K."]
  },
  {
    level: "🔴 Рівень 3 · Профі (Зв'язка)",
    title: "Урок 5: Діагональна зв'язка ферзя",
    desc: "Слон зв'язує чорного ферзя d6 з королем g8 по діагоналі a3–f8.",
    goal: "Зв'яжи ферзя ходом слона c2 → b3.",
    fromR: 6, fromC: 2, toR: 5, toC: 1,
    rows: ["......k.",".....ppp","...q....","........","........","........","..B..PPP","......K."]
  }
];

const BOT_LEVELS_V2 = [
  { id: "easy", label: "Новачок (700)", depth: 1, ms: 90 },
  { id: "med", label: "Любитель (1300)", depth: 2, ms: 180 },
  { id: "hard", label: "Розрядник (1800)", depth: 3, ms: 340 },
  { id: "pro", label: "Профі (2300)", depth: 4, ms: 650 }
];

const PRE_OPENINGS = [
  { id: "free", name: "Вільний", seq: [] },
  { id: "london", name: "Лондон", seq: ["d2d4", "d7d5", "c1f4"] },
  { id: "italian", name: "Італійська", seq: ["e2e4", "e7e5", "g1f3", "b8c6", "f1c4"] },
  { id: "sicilian", name: "Сицилійський", seq: ["e2e4", "c7c5"] },
  { id: "french", name: "Французький", seq: ["e2e4", "e7e6", "d2d4", "d7d5"] },
  { id: "slav", name: "Слов'янський", seq: ["d2d4", "d7d5", "c2c4", "c7c6"] },
  { id: "kid", name: "Староіндійський", seq: ["d2d4", "g8f6", "c2c4", "g7g6"] },
  { id: "grob", name: "Атака Гроба", seq: ["g2g4"] }
];

function parseLessonGrid(rows) {
  return rows.map(r => r.split("").map(ch => ch === "." ? "" : ch));
}

function calcMaterialInfo(grid, mySide) {
  const vals = { p: 1, n: 3, b: 3, r: 5, q: 9 }, st = { p: 8, n: 2, b: 2, r: 2, q: 1 };
  const cW = { p: 0, n: 0, b: 0, r: 0, q: 0 }, cB = { p: 0, n: 0, b: 0, r: 0, q: 0 };
  let sW = 0, sB = 0;
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
    const ch = grid[r][c]; if (!ch) continue;
    const k = ch.toLowerCase(); if (!vals[k]) continue;
    if (ch === ch.toUpperCase()) { cW[k]++; sW += vals[k]; } else { cB[k]++; sB += vals[k]; }
  }
  const sym = { q: "♕", r: "♖", b: "♗", n: "♘", p: "♙" };
  let lW = "", lB = "";
  for (let k of ["q", "r", "b", "n", "p"]) {
    lW += sym[k].repeat(Math.max(0, st[k] - cW[k]));
    lB += sym[k].repeat(Math.max(0, st[k] - cB[k]));
  }
  const diff = mySide === "w" ? (sW - sB) : (sB - sW);
  return `Втрати: ${(mySide === "w" ? lW : lB) || "—"} | Суперник: ${(mySide === "w" ? lB : lW) || "—"} | Баланс: ${diff === 0 ? "0" : (diff > 0 ? "+" + diff : diff)}`;
}

function explainPositionPro(st) {
  try {
    if (typeof buildPositionReport === "function") {
      const rep = buildPositionReport(st.grid, st.turn);
      if (rep && rep.summary) return rep.summary;
    }
    const chk = typeof isKingAttackedStrict === "function" ? isKingAttackedStrict(st.grid, st.turn) : false;
    if (chk) return "⚠️ ШАХ! Твій король під прямим ударом — захисти його, перекрий лінію або відійди.";
    if (typeof findSeriousThreats === "function") {
      const thr = findSeriousThreats(st.grid, st.turn);
      if (thr && thr.length) return "🚨 Загроза: " + thr[0];
    }
    if (typeof findHangingPieces === "function") {
      const hang = findHangingPieces(st.grid, st.turn);
      if (hang && hang.length) return "🎯 Увага на незахищені фігури: " + hang[0];
    }
  } catch (e) {}
  const op = typeof detectOpeningByMoves === "function" ? detectOpeningByMoves(st.moves) : null;
  if (op && op.known && st.moves.length > 0 && st.moves.length <= 12) {
    return `📘 ${op.name}: ${op.idea} Ціль: ${op.goals}`;
  }
  if (st.mode === "trainer" && st.pack && st.pack.options && st.pack.options.length) {
    const best = st.pack.options[0];
    return `🎯 Аналіз тренера (${st.pack.phase}): Найсильніший хід ${best.label} (${best.evalTxt}). Зелена стрілка — головний удар, сірі — запасні плани.`;
  }
  return "💡 Порада тренера: Контролюй центр (e4/d4), виводь легкі фігури та стеж за захистом кожної фігури.";
}

function pushUndoSnap(st) {
  if (!st.undoStack) st.undoStack = [];
  st.undoStack.push({ grid: copyG(st.grid), turn: st.turn, castle: cloneCastle(st.castle), ep: st.ep, halfMoves: st.halfMoves || 0, moves: [...st.moves] });
}

function undoLastMoveV2(st, onRedraw) {
  if (!st.undoStack || !st.undoStack.length || st.over || st.mode === "online") return;
  const s = st.undoStack.pop();
  st.grid = s.grid; st.turn = s.turn; st.castle = s.castle; st.ep = s.ep; st.halfMoves = s.halfMoves; st.moves = s.moves;
  st.selected = null; st.hintArrow = null; st.pack = st.mode === "trainer" ? buildTrainerPackV2(st) : null;
  V2Audio.play("move"); onRedraw();
}
