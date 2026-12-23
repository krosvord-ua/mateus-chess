const V2Audio = {
  ctx: null,
  play(type) {
    try {
      if (!this.ctx) this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      const o = this.ctx.createOscillator(), g = this.ctx.createGain();
      o.connect(g); g.connect(this.ctx.destination);
      const now = this.ctx.currentTime;
      o.type = type === "capture" ? "triangle" : "sine";
      o.frequency.setValueAtTime(type === "check" ? 540 : (type === "capture" ? 190 : 280), now);
      o.frequency.exponentialRampToValueAtTime(type === "check" ? 680 : 90, now + 0.08);
      g.gain.setValueAtTime(0.18, now); g.gain.exponentialRampToValueAtTime(0.01, now + 0.08);
      o.start(now); o.stop(now + 0.08);
    } catch (e) {}
  }
};

const BOT_LEVELS_V2 = [
  { id: "easy", label: "Новачок", depth: 1, ms: 90 },
  { id: "med", label: "Середній", depth: 2, ms: 180 },
  { id: "hard", label: "Розрядник", depth: 3, ms: 320 },
  { id: "pro", label: "Майстер", depth: 4, ms: 600 }
];

const PRE_OPENINGS = [
  { id: "free", name: "Вільний", seq: [] },
  { id: "london", name: "Лондон", seq: ["d2d4", "d7d5", "c1f4"] },
  { id: "grob", name: "Гроб", seq: ["g2g4"] },
  { id: "nimzo", name: "Німцовіч-Ларсен", seq: ["b2b3"] },
  { id: "french", name: "Французький", seq: ["e2e4", "e7e6", "d2d4", "d7d5"] },
  { id: "slav", name: "Слов'янський", seq: ["d2d4", "d7d5", "c2c4", "c7c6"] },
  { id: "kid", name: "Староіндійський", seq: ["d2d4", "g8f6", "c2c4", "g7g6"] },
  { id: "italian", name: "Італійська", seq: ["e2e4", "e7e5", "g1f3", "b8c6", "f1c4"] }
];

const TACTIC_PUZZLES_V2 = [
  { title: "Задача #1 · Мат в 1 хід турою", hint: "Тура з a1 іде на останню горизонталь a8.", sol:, rows: ["......k.",".....ppp","........","........","........","........",".....PPP","R.....K."] },
  { title: "Задача #2 · Дитячий мат (пункт f7)", hint: "Ферзь h5 б'є слабкий пішак f7 під захистом слона c4.", sol:, rows: ["r1bqkbnr","pppp.ppp","..n.....","....p..Q","..B.P...","........","PPPP.PPP","RNB.K.NR"] },
  { title: "Задача #3 · Кінська вилка на c7", hint: "Кінь e5 стрибає на c7 і атакує короля e8 та туру a8.", sol:, rows: ["r...k...","pp..pppp","........","....N...","........","........","PPPPPPPP","R...K..R"] },
  { title: "Задача #4 · Мат ферзем на g7", hint: "Ферзь g6 іде на g7 під захистом короля f6.", sol:, rows: ["......k.","........",".....KQb","........","........","........","........","........"] },
  { title: "Задача #5 · Спертий мат конем", hint: "Кінь h6 стрибає на f7 і ставить мат королю h8.", sol:, rows: ["......rk","......pp",".......N","........","........","........",".....PPP","......K."] }
];

function parsePuzzleGridV2(rows) {
  return rows.map(r => r.split("").map(ch => ch === "." ? null : ch));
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
  for (let k of ["q", "r", "b", "n", "p"]) { lW += sym[k].repeat(Math.max(0, st[k] - cW[k])); lB += sym[k].repeat(Math.max(0, st[k] - cB[k])); }
  const diff = mySide === "w" ? (sW - sB) : (sB - sW);
  return `Мої втрати: ${(mySide === "w" ? lW : lB) || "немає"} | Втрати суперника: ${(mySide === "w" ? lB : lW) || "немає"} | Баланс: ${diff === 0 ? "0 (рівність)" : (diff > 0 ? "+" + diff : diff)}`;
}

function getCoachAdvice(st) {
  const op = typeof detectOpeningByMoves === "function" ? detectOpeningByMoves(st.moves) : null;
  if (op && op.known && st.moves.length > 0 && st.moves.length <= 12) return `${op.name}: ${op.idea}`;
  return "Початок партії: контролюй центр, виводь коней і слонів та бережи короля.";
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
