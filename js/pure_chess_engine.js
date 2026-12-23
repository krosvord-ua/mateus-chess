// Повноцінний автономний генератор усіх шахових правил (100% без залежностей)
window.startGrid = function() {
  return [
    ["r","n","b","q","k","b","n","r"],
    ["p","p","p","p","p","p","p","p"],
    ["","","","","","","",""],
    ["","","","","","","",""],
    ["","","","","","","",""],
    ["","","","","","","",""],
    ["P","P","P","P","P","P","P","P"],
    ["R","N","B","Q","K","B","N","R"]
  ];
};
window.FRESH_CASTLE = { wK: true, wQ: true, bK: true, bQ: true };
window.cloneCastle = (c) => ({ wK: !!(c&&c.wK), wQ: !!(c&&c.wQ), bK: !!(c&&c.bK), bQ: !!(c&&c.bQ) });
window.copyG = (g) => g.map(r => [...r]);
window.sqName = (r, c) => "abcdefgh"[c] + (8 - r);

function isWhitePiece(ch) { return ch && ch >= "A" && ch <= "Z"; }
function sideOf(ch) { return !ch ? null : (isWhitePiece(ch) ? "w" : "b"); }

function rawMovesForPiece(g, r, c, meta) {
  const ch = g[r][c];
  if (!ch) return [];
  const side = sideOf(ch), isW = side === "w", k = ch.toLowerCase();
  const out = [];
  const add = (tr, tc, promo) => {
    if (tr < 0 || tr > 7 || tc < 0 || tc > 7) return false;
    const tgt = g[tr][tc];
    if (tgt && sideOf(tgt) === side) return false;
    out.push(promo ? [r, c, tr, tc, promo] : [r, c, tr, tc]);
    return !tgt;
  };

  if (k === "p") {
    const dir = isW ? -1 : 1, startR = isW ? 6 : 1, promoR = isW ? 0 : 7;
    if (r + dir >= 0 && r + dir <= 7 && !g[r + dir][c]) {
      if (r + dir === promoR) add(r + dir, c, isW ? "Q" : "q");
      else {
        add(r + dir, c);
        if (r === startR && !g[r + 2 * dir][c]) add(r + 2 * dir, c);
      }
    }
    for (let dc of [-1, 1]) {
      const tr = r + dir, tc = c + dc;
      if (tr >= 0 && tr <= 7 && tc >= 0 && tc <= 7) {
        const tgt = g[tr][tc];
        if (tgt && sideOf(tgt) !== side) {
          if (tr === promoR) add(tr, tc, isW ? "Q" : "q");
          else add(tr, tc);
        } else if (meta && meta.ep && meta.ep[0] === tr && meta.ep[1] === tc) {
          out.push([r, c, tr, tc]);
        }
      }
    }
  } else if (k === "n") {
    for (let [dr, dc] of [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]]) add(r + dr, c + dc);
  } else if (k === "k") {
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) if (dr || dc) add(r + dr, c + dc);
    if (meta && meta.castle) {
      const row = isW ? 7 : 0;
      if (r === row && c === 4) {
        if ((isW ? meta.castle.wK : meta.castle.bK) && !g[row][5] && !g[row][6] && g[row][7] === (isW ? "R" : "r")) out.push([row, 4, row, 6]);
        if ((isW ? meta.castle.wQ : meta.castle.bQ) && !g[row][3] && !g[row][2] && !g[row][1] && g[row][0] === (isW ? "R" : "r")) out.push([row, 4, row, 2]);
      }
    }
  } else {
    const dirs = [];
    if (k === "r" || k === "q") dirs.push([-1,0],[1,0],[0,-1],[0,1]);
    if (k === "b" || k === "q") dirs.push([-1,-1],[-1,1],[1,-1],[1,1]);
    for (let [dr, dc] of dirs) {
      let tr = r + dr, tc = c + dc;
      while (add(tr, tc)) { tr += dr; tc += dc; }
    }
  }
  return out;
}

window.isKingAttackedStrict = function(g, side) {
  let kr = -1, kc = -1, kCh = side === "w" ? "K" : "k";
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) if (g[r][c] === kCh) { kr = r; kc = c; }
  if (kr === -1) return false;
  const opp = side === "w" ? "b" : "w";
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
    if (sideOf(g[r][c]) === opp) {
      const mvs = rawMovesForPiece(g, r, c, null);
      if (mvs.some(m => m[2] === kr && m[3] === kc)) return true;
    }
  }
  return false;
};

window.stepPiece = function(g, mv, meta) {
  const [r1, c1, r2, c2, promo] = mv;
  const ch = g[r1][c1], k = ch.toLowerCase(), isW = isWhitePiece(ch);
  if (meta && meta.ep && k === "p" && c1 !== c2 && !g[r2][c2]) g[r1][c2] = "";
  if (k === "k" && Math.abs(c2 - c1) === 2) {
    if (c2 === 6) { g[r1][5] = g[r1][7]; g[r1][7] = ""; }
    if (c2 === 2) { g[r1][3] = g[r1][0]; g[r1][0] = ""; }
  }
  g[r2][c2] = promo ? promo : ch;
  g[r1][c1] = "";
  if (meta) {
    meta.ep = (k === "p" && Math.abs(r2 - r1) === 2) ? [(r1 + r2) / 2, c1] : null;
    if (meta.castle) {
      if (ch === "K") { meta.castle.wK = false; meta.castle.wQ = false; }
      if (ch === "k") { meta.castle.bK = false; meta.castle.bQ = false; }
      if (r1 === 7 && c1 === 0) meta.castle.wQ = false;
      if (r1 === 7 && c1 === 7) meta.castle.wK = false;
      if (r1 === 0 && c1 === 0) meta.castle.bQ = false;
      if (r1 === 0 && c1 === 7) meta.castle.bK = false;
    }
  }
};

window.validMoves = function(g, side, meta) {
  const legal = [];
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
    if (sideOf(g[r][c]) !== side) continue;
    for (let mv of rawMovesForPiece(g, r, c, meta)) {
      if (g[r][c].toLowerCase() === "k" && Math.abs(mv[3] - c) === 2) {
        if (isKingAttackedStrict(g, side)) continue;
        const mid = copyG(g); mid[r][(c + mv[3]) / 2] = g[r][c]; mid[r][c] = "";
        if (isKingAttackedStrict(mid, side)) continue;
      }
      const ng = copyG(g);
      stepPiece(ng, mv, meta ? { ep: meta.ep, castle: cloneCastle(meta.castle) } : null);
      if (!isKingAttackedStrict(ng, side)) legal.push(mv);
    }
  }
  return legal;
};

window.fastStaticEval = function(g, side) {
  const vals = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
  let sc = 0;
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
    const ch = g[r][c]; if (!ch) continue;
    const v = vals[ch.toLowerCase()] || 0;
    const centerBonus = (r >= 2 && r <= 5 && c >= 2 && c <= 5) ? 12 : 0;
    sc += isWhitePiece(ch) ? (v + centerBonus) : -(v + centerBonus);
  }
  return side === "w" ? sc : -sc;
};

window.searchBestMoveTimed = function(g, meta, side, depth) {
  const mvs0 = validMoves(g, side, meta);
  if (!mvs0.length) return { move: null, score: 0 };
  if (depth === 1 && Math.random() < 0.65) {
    return { move: mvs0[Math.floor(Math.random() * mvs0.length)], score: 0 };
  }
  const mvs = validMoves(g, side, meta);
  if (!mvs.length) return { move: null, score: 0 };
  let bestMv = mvs[0], bestSc = -99999;
  const opp = side === "w" ? "b" : "w";
  for (let mv of mvs) {
    const ng = copyG(g);
    const nMeta = meta ? { ep: meta.ep, castle: cloneCastle(meta.castle) } : null;
    stepPiece(ng, mv, nMeta);
    let sc = fastStaticEval(ng, side) + (Math.random() * 14 - 7);
    if (depth >= 2) {
      const replies = validMoves(ng, opp, nMeta);
      if (!replies.length) sc = isKingAttackedStrict(ng, opp) ? 90000 : 0;
      else {
        let worstReply = 99999;
        for (let rm of replies) {
          const rg = copyG(ng); stepPiece(rg, rm, null);
          const rSc = fastStaticEval(rg, side);
          if (rSc < worstReply) worstReply = rSc;
        }
        sc = worstReply + (Math.random() * 10 - 5);
      }
    }
    if (sc > bestSc) { bestSc = sc; bestMv = mv; }
  }
  return { move: bestMv, score: bestSc };
};
