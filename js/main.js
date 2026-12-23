const appState = {
  screen: "menu", mode: "bot", botLevel: "med",
  boardTheme: localStorage.getItem("v2_btheme") || "classic",
  playerSide: "w", preOpening: "free", hintArrow: null, flipped: false,
  lessonIdx: 0, lessonsDone: parseInt(localStorage.getItem("v2_lessons_ok") || "0", 10), lessonHint: false,
  undoStack: [], timeId: "10+0", clockW: 600, clockB: 600, clockStarted: false, lastTick: Date.now(),
  over: false, summary: null, grid: startGrid(), turn: "w", castle: cloneCastle(FRESH_CASTLE),
  ep: null, halfMoves: 0, moves: [], reviewPly: 0, pack: null, selected: null,
  online: makeOnlineStateV2(), status: "Твій хід (білі)"
};

function startLesson(idx) {
  const les = ACADEMY_LESSONS[idx % ACADEMY_LESSONS.length];
  appState.lessonIdx = idx % ACADEMY_LESSONS.length;
  appState.screen = "game"; appState.mode = "lesson"; appState.over = false; appState.flipped = false;
  appState.lessonHint = false; appState.hintArrow = null;
  appState.grid = parseLessonGrid(les.rows); appState.turn = "w";
  appState.castle = cloneCastle(FRESH_CASTLE); for (let k in appState.castle) appState.castle[k] = false;
  appState.ep = null; appState.halfMoves = 0; appState.moves = []; appState.undoStack = []; appState.selected = null; appState.pack = null;
  appState.status = les.title; 
window.renderGridV2 = function(grid, dots, pack, flipped) {
  const board = document.createElement("div");
  board.style.cssText = "width:100%;max-width:410px;margin:0 auto;aspect-ratio:1/1;display:grid;grid-template-columns:repeat(8,1fr);grid-template-rows:repeat(8,1fr);border-radius:6px;overflow:hidden;position:relative;box-shadow:0 6px 20px rgba(0,0,0,0.6);border:2px solid #2D333B;background:#739552;";
  const rows = Array.from({ length: 8 }, (_, i) => (flipped ? 7 - i : i));
  const cols = Array.from({ length: 8 }, (_, i) => (flipped ? 7 - i : i));
  const lastMv = appState.moves && appState.moves.length ? appState.moves[appState.moves.length - 1] : null;
  let chkNow = false;
  try { chkNow = isKingAttackedStrict(grid, appState.turn); } catch (e) {}

  rows.forEach((r, ri) => cols.forEach((c, ci) => {
    const sq = document.createElement("div");
    const isLight = (r + c) % 2 === 0;
    const ch = grid && grid[r] ? grid[r][c] : null;
    const isKingChk = chkNow && ch && ch.toLowerCase() === "k" && ((ch === "K") === (appState.turn === "w"));
    const isSel = appState.screen === "game" && appState.selected && appState.selected[0] === r && appState.selected[1] === c;
    const targetMv = (dots || []).find(mv => mv[2] === r && mv[3] === c);
    const isLast = lastMv && ((lastMv[0] === r && lastMv[1] === c) || (lastMv[2] === r && lastMv[3] === c));

    let bg = isLight ? "#EBECD0" : "#739552";
    if (appState.boardTheme === "wood") bg = isLight ? "#F0D9B5" : "#B58863";
    if (appState.boardTheme === "dark") bg = isLight ? "#4B5563" : "#262930";
    if (isSel || isLast) bg = isLight ? "#F5F682" : "#B9CA43";
    if (isKingChk) bg = "#E04F4F";

    sq.style.cssText = `background:${bg};display:flex;align-items:center;justify-content:center;position:relative;cursor:pointer;user-select:none;aspect-ratio:1/1;overflow:hidden;`;
    const coordColor = isLight ? (appState.boardTheme === "wood" ? "#B58863" : "#739552") : (appState.boardTheme === "wood" ? "#F0D9B5" : "#EBECD0");

    if (ci === 0) {
      const spR = document.createElement("span");
      spR.textContent = String(8 - r);
      spR.style.cssText = `position:absolute;top:2px;left:3px;font-size:10px;font-weight:800;color:${coordColor};pointer-events:none;line-height:1;z-index:1;`;
      sq.appendChild(spR);
    }
    if (ri === 7) {
      const spF = document.createElement("span");
      spF.textContent = "abcdefgh"[c];
      spF.style.cssText = `position:absolute;bottom:2px;right:3px;font-size:10px;font-weight:800;color:${coordColor};pointer-events:none;line-height:1;z-index:1;`;
      sq.appendChild(spF);
    }
    if (ch) {
      const key = (ch === ch.toUpperCase() ? "w" : "b") + ch.toUpperCase();
      const wrap = document.createElement("div");
      wrap.style.cssText = "width:84%;height:84%;display:flex;align-items:center;justify-content:center;pointer-events:none;z-index:2;";
      if (typeof SVG_PIECES !== "undefined" && SVG_PIECES[key]) {
        wrap.innerHTML = SVG_PIECES[key];
      } else {
        wrap.innerHTML = `<img src="assets/pieces/2d-matte/${key}.png" style="width:100%;height:100%;object-fit:contain">`;
      }
      sq.appendChild(wrap);
    }
    if (targetMv) {
      const dot = document.createElement("div");
      dot.style.cssText = ch
        ? "position:absolute;inset:6%;border-radius:50%;border:4px solid rgba(0,0,0,0.25);pointer-events:none;z-index:3;"
        : "width:30%;height:30%;border-radius:50%;background:rgba(0,0,0,0.22);pointer-events:none;z-index:3;";
      sq.appendChild(dot);
    }
    sq.onclick = () => tapSquare(r, c);
    board.appendChild(sq);
  }));

  let activePack = appState.hintArrow ? { options: [{ mv: appState.hintArrow }], selectedIdx: 0 } : pack;
  if (!activePack && appState.mode === 'trainer' && typeof computeCoachArrows === 'function') { try { const arr = computeCoachArrows(grid, appState.turn, []); if (arr && arr.length) activePack = { options: arr.map(a => ({ mv: [a.fromR, a.fromC, a.toR, a.toC] })), selectedIdx: 0 }; } catch(e){} }
  if (activePack && typeof buildArrowsV2 === "function") {
    try { board.insertAdjacentHTML("beforeend", buildArrowsV2(activePack)); } catch (e) {}
  }
  return board;
};

draw();
}

function makeBotReply() {
  const botSide = appState.playerSide === "w" ? "b" : "w";
  if ((appState.mode === "bot" || appState.mode === "trainer") && appState.turn === botSide && !appState.over) {
    const lvl = BOT_LEVELS_V2.find(x => x.id === appState.botLevel) || BOT_LEVELS_V2[1];
    const reply = searchBestMoveTimed(appState.grid, appState, botSide, lvl.depth, lvl.ms).move;
    if (reply) { stepPiece(appState.grid, reply, appState); appState.moves.push(reply); addMoveIncrement(appState, botSide); appState.turn = appState.playerSide; }
  }
}

function resetMatch(mode) {
  stopOnlineV2(appState);
  if (mode === "lesson") { startLesson(appState.lessonIdx); return; }
  appState.screen = "game"; appState.mode = mode; appState.over = false; appState.summary = null;
  appState.flipped = (appState.playerSide === "b" && mode !== "solo");
  appState.grid = startGrid(); appState.turn = "w"; appState.castle = cloneCastle(FRESH_CASTLE);
  appState.ep = null; appState.halfMoves = 0; appState.moves = []; appState.undoStack = []; appState.selected = null; appState.hintArrow = null;
  syncClocksFromPreset(appState);

  const opObj = PRE_OPENINGS.find(o => o.id === appState.preOpening);
  const seqToPlay = (appState.customSeq && appState.customSeq.length) ? appState.customSeq : (opObj ? opObj.seq : []);
  appState.customSeq = null;
  if (seqToPlay.length) {
    for (let uci of seqToPlay) {
      const r1 = 8 - parseInt(uci[1], 10), c1 = uci.charCodeAt(0) - 97;
      const r2 = 8 - parseInt(uci[3], 10), c2 = uci.charCodeAt(2) - 97;
      const mv = validMoves(appState.grid, appState.turn, appState).find(m => m[0] === r1 && m[1] === c1 && m[2] === r2 && m[3] === c2);
      if (mv) { stepPiece(appState.grid, mv, appState); appState.moves.push(mv); appState.turn = appState.turn === "w" ? "b" : "w"; }
    }
  }
  if (mode === "bot" || mode === "trainer") makeBotReply();
  appState.pack = mode === "trainer" ? buildTrainerPackV2(appState) : null;
  appState.status = appState.turn === appState.playerSide ? "Твій хід" : "Хід суперника";
  
window.renderGridV2 = function(grid, dots, pack, flipped) {
  const board = document.createElement("div");
  board.style.cssText = "width:100%;max-width:410px;margin:0 auto;aspect-ratio:1/1;display:grid;grid-template-columns:repeat(8,1fr);grid-template-rows:repeat(8,1fr);border-radius:6px;overflow:hidden;position:relative;box-shadow:0 6px 20px rgba(0,0,0,0.6);border:2px solid #2D333B;background:#739552;";
  const rows = Array.from({ length: 8 }, (_, i) => (flipped ? 7 - i : i));
  const cols = Array.from({ length: 8 }, (_, i) => (flipped ? 7 - i : i));
  const lastMv = appState.moves && appState.moves.length ? appState.moves[appState.moves.length - 1] : null;
  let chkNow = false;
  try { chkNow = isKingAttackedStrict(grid, appState.turn); } catch (e) {}

  rows.forEach((r, ri) => cols.forEach((c, ci) => {
    const sq = document.createElement("div");
    const isLight = (r + c) % 2 === 0;
    const ch = grid && grid[r] ? grid[r][c] : null;
    const isKingChk = chkNow && ch && ch.toLowerCase() === "k" && ((ch === "K") === (appState.turn === "w"));
    const isSel = appState.screen === "game" && appState.selected && appState.selected[0] === r && appState.selected[1] === c;
    const targetMv = (dots || []).find(mv => mv[2] === r && mv[3] === c);
    const isLast = lastMv && ((lastMv[0] === r && lastMv[1] === c) || (lastMv[2] === r && lastMv[3] === c));

    let bg = isLight ? "#EBECD0" : "#739552";
    if (appState.boardTheme === "wood") bg = isLight ? "#F0D9B5" : "#B58863";
    if (appState.boardTheme === "dark") bg = isLight ? "#4B5563" : "#262930";
    if (isSel || isLast) bg = isLight ? "#F5F682" : "#B9CA43";
    if (isKingChk) bg = "#E04F4F";

    sq.style.cssText = `background:${bg};display:flex;align-items:center;justify-content:center;position:relative;cursor:pointer;user-select:none;aspect-ratio:1/1;overflow:hidden;`;
    const coordColor = isLight ? (appState.boardTheme === "wood" ? "#B58863" : "#739552") : (appState.boardTheme === "wood" ? "#F0D9B5" : "#EBECD0");

    if (ci === 0) {
      const spR = document.createElement("span");
      spR.textContent = String(8 - r);
      spR.style.cssText = `position:absolute;top:2px;left:3px;font-size:10px;font-weight:800;color:${coordColor};pointer-events:none;line-height:1;z-index:1;`;
      sq.appendChild(spR);
    }
    if (ri === 7) {
      const spF = document.createElement("span");
      spF.textContent = "abcdefgh"[c];
      spF.style.cssText = `position:absolute;bottom:2px;right:3px;font-size:10px;font-weight:800;color:${coordColor};pointer-events:none;line-height:1;z-index:1;`;
      sq.appendChild(spF);
    }
    if (ch) {
      const key = (ch === ch.toUpperCase() ? "w" : "b") + ch.toUpperCase();
      const wrap = document.createElement("div");
      wrap.style.cssText = "width:84%;height:84%;display:flex;align-items:center;justify-content:center;pointer-events:none;z-index:2;";
      if (typeof SVG_PIECES !== "undefined" && SVG_PIECES[key]) {
        wrap.innerHTML = SVG_PIECES[key];
      } else {
        wrap.innerHTML = `<img src="assets/pieces/2d-matte/${key}.png" style="width:100%;height:100%;object-fit:contain">`;
      }
      sq.appendChild(wrap);
    }
    if (targetMv) {
      const dot = document.createElement("div");
      dot.style.cssText = ch
        ? "position:absolute;inset:6%;border-radius:50%;border:4px solid rgba(0,0,0,0.25);pointer-events:none;z-index:3;"
        : "width:30%;height:30%;border-radius:50%;background:rgba(0,0,0,0.22);pointer-events:none;z-index:3;";
      sq.appendChild(dot);
    }
    sq.onclick = () => tapSquare(r, c);
    board.appendChild(sq);
  }));

  let activePack = appState.hintArrow ? { options: [{ mv: appState.hintArrow }], selectedIdx: 0 } : pack;
  if (!activePack && appState.mode === 'trainer' && typeof computeCoachArrows === 'function') { try { const arr = computeCoachArrows(grid, appState.turn, []); if (arr && arr.length) activePack = { options: arr.map(a => ({ mv: [a.fromR, a.fromC, a.toR, a.toC] })), selectedIdx: 0 }; } catch(e){} }
  if (activePack && typeof buildArrowsV2 === "function") {
    try { board.insertAdjacentHTML("beforeend", buildArrowsV2(activePack)); } catch (e) {}
  }
  return board;
};

draw();
}

function tickClock() {
  if (appState.screen !== "game" || appState.over || !appState.clockStarted || appState.timeId === "off" || appState.mode === "lesson") { appState.lastTick = Date.now(); return; }
  const now = Date.now(), dt = Math.min(2, (now - appState.lastTick) / 1000); appState.lastTick = now;
  if (appState.turn === "w") appState.clockW = Math.max(0, appState.clockW - dt); else appState.clockB = Math.max(0, appState.clockB - dt);
  if (appState.clockW <= 0 || appState.clockB <= 0) {
    const wFlag = appState.clockW <= 0;
    const sc = appState.mode === "online" ? ((wFlag ? "w" : "b") === appState.online.mySide ? 0 : 1) : (wFlag ? 0 : 1);
    finishV2Match(appState, sc, wFlag ? "Час білих вийшов" : "Час чорних вийшов"); 
window.renderGridV2 = function(grid, dots, pack, flipped) {
  const board = document.createElement("div");
  board.style.cssText = "width:100%;max-width:410px;margin:0 auto;aspect-ratio:1/1;display:grid;grid-template-columns:repeat(8,1fr);grid-template-rows:repeat(8,1fr);border-radius:6px;overflow:hidden;position:relative;box-shadow:0 6px 20px rgba(0,0,0,0.6);border:2px solid #2D333B;background:#739552;";
  const rows = Array.from({ length: 8 }, (_, i) => (flipped ? 7 - i : i));
  const cols = Array.from({ length: 8 }, (_, i) => (flipped ? 7 - i : i));
  const lastMv = appState.moves && appState.moves.length ? appState.moves[appState.moves.length - 1] : null;
  let chkNow = false;
  try { chkNow = isKingAttackedStrict(grid, appState.turn); } catch (e) {}

  rows.forEach((r, ri) => cols.forEach((c, ci) => {
    const sq = document.createElement("div");
    const isLight = (r + c) % 2 === 0;
    const ch = grid && grid[r] ? grid[r][c] : null;
    const isKingChk = chkNow && ch && ch.toLowerCase() === "k" && ((ch === "K") === (appState.turn === "w"));
    const isSel = appState.screen === "game" && appState.selected && appState.selected[0] === r && appState.selected[1] === c;
    const targetMv = (dots || []).find(mv => mv[2] === r && mv[3] === c);
    const isLast = lastMv && ((lastMv[0] === r && lastMv[1] === c) || (lastMv[2] === r && lastMv[3] === c));

    let bg = isLight ? "#EBECD0" : "#739552";
    if (appState.boardTheme === "wood") bg = isLight ? "#F0D9B5" : "#B58863";
    if (appState.boardTheme === "dark") bg = isLight ? "#4B5563" : "#262930";
    if (isSel || isLast) bg = isLight ? "#F5F682" : "#B9CA43";
    if (isKingChk) bg = "#E04F4F";

    sq.style.cssText = `background:${bg};display:flex;align-items:center;justify-content:center;position:relative;cursor:pointer;user-select:none;aspect-ratio:1/1;overflow:hidden;`;
    const coordColor = isLight ? (appState.boardTheme === "wood" ? "#B58863" : "#739552") : (appState.boardTheme === "wood" ? "#F0D9B5" : "#EBECD0");

    if (ci === 0) {
      const spR = document.createElement("span");
      spR.textContent = String(8 - r);
      spR.style.cssText = `position:absolute;top:2px;left:3px;font-size:10px;font-weight:800;color:${coordColor};pointer-events:none;line-height:1;z-index:1;`;
      sq.appendChild(spR);
    }
    if (ri === 7) {
      const spF = document.createElement("span");
      spF.textContent = "abcdefgh"[c];
      spF.style.cssText = `position:absolute;bottom:2px;right:3px;font-size:10px;font-weight:800;color:${coordColor};pointer-events:none;line-height:1;z-index:1;`;
      sq.appendChild(spF);
    }
    if (ch) {
      const key = (ch === ch.toUpperCase() ? "w" : "b") + ch.toUpperCase();
      const wrap = document.createElement("div");
      wrap.style.cssText = "width:84%;height:84%;display:flex;align-items:center;justify-content:center;pointer-events:none;z-index:2;";
      if (typeof SVG_PIECES !== "undefined" && SVG_PIECES[key]) {
        wrap.innerHTML = SVG_PIECES[key];
      } else {
        wrap.innerHTML = `<img src="assets/pieces/2d-matte/${key}.png" style="width:100%;height:100%;object-fit:contain">`;
      }
      sq.appendChild(wrap);
    }
    if (targetMv) {
      const dot = document.createElement("div");
      dot.style.cssText = ch
        ? "position:absolute;inset:6%;border-radius:50%;border:4px solid rgba(0,0,0,0.25);pointer-events:none;z-index:3;"
        : "width:30%;height:30%;border-radius:50%;background:rgba(0,0,0,0.22);pointer-events:none;z-index:3;";
      sq.appendChild(dot);
    }
    sq.onclick = () => tapSquare(r, c);
    board.appendChild(sq);
  }));

  let activePack = appState.hintArrow ? { options: [{ mv: appState.hintArrow }], selectedIdx: 0 } : pack;
  if (!activePack && appState.mode === 'trainer' && typeof computeCoachArrows === 'function') { try { const arr = computeCoachArrows(grid, appState.turn, []); if (arr && arr.length) activePack = { options: arr.map(a => ({ mv: [a.fromR, a.fromC, a.toR, a.toC] })), selectedIdx: 0 }; } catch(e){} }
  if (activePack && typeof buildArrowsV2 === "function") {
    try { board.insertAdjacentHTML("beforeend", buildArrowsV2(activePack)); } catch (e) {}
  }
  return board;
};

draw(); return;
  }
  const wEl = document.getElementById("clk-w"), bEl = document.getElementById("clk-b");
  if (wEl) wEl.textContent = fmtTime(appState.clockW); if (bEl) bEl.textContent = fmtTime(appState.clockB);
}

function tapSquare(r, c) {
  if (appState.over || appState.screen !== "game") return;
  if (appState.mode === "online" && appState.turn !== appState.online.mySide) return;
  let leg = []; try { leg = validMoves(appState.grid, appState.turn, appState); } catch(e) { st.textContent = 'Помилка правил: ' + e.message; }
  if (appState.selected) {
    const [sr, sc] = appState.selected;
    const mv = leg.find(m => m[0] === sr && m[1] === sc && m[2] === r && m[3] === c);
    if (mv) {
      appState.hintArrow = null;
      if (appState.mode === "lesson") {
        const les = ACADEMY_LESSONS[appState.lessonIdx];
        if (mv[0] === les.fromR && mv[1] === les.fromC && mv[2] === les.toR && mv[3] === les.toC) {
          stepPiece(appState.grid, mv, appState); V2Audio.play("check"); appState.selected = null; appState.over = true;
          appState.lessonsDone++; localStorage.setItem("v2_lessons_ok", String(appState.lessonsDone));
          appState.status = "✅ Відмінно! Урок пройдено!";
        } else { V2Audio.play("capture"); appState.selected = null; appState.status = "❌ Інший хід. Натисни «Показати стрілку»"; }
        
window.renderGridV2 = function(grid, dots, pack, flipped) {
  const board = document.createElement("div");
  board.style.cssText = "width:100%;max-width:410px;margin:0 auto;aspect-ratio:1/1;display:grid;grid-template-columns:repeat(8,1fr);grid-template-rows:repeat(8,1fr);border-radius:6px;overflow:hidden;position:relative;box-shadow:0 6px 20px rgba(0,0,0,0.6);border:2px solid #2D333B;background:#739552;";
  const rows = Array.from({ length: 8 }, (_, i) => (flipped ? 7 - i : i));
  const cols = Array.from({ length: 8 }, (_, i) => (flipped ? 7 - i : i));
  const lastMv = appState.moves && appState.moves.length ? appState.moves[appState.moves.length - 1] : null;
  let chkNow = false;
  try { chkNow = isKingAttackedStrict(grid, appState.turn); } catch (e) {}

  rows.forEach((r, ri) => cols.forEach((c, ci) => {
    const sq = document.createElement("div");
    const isLight = (r + c) % 2 === 0;
    const ch = grid && grid[r] ? grid[r][c] : null;
    const isKingChk = chkNow && ch && ch.toLowerCase() === "k" && ((ch === "K") === (appState.turn === "w"));
    const isSel = appState.screen === "game" && appState.selected && appState.selected[0] === r && appState.selected[1] === c;
    const targetMv = (dots || []).find(mv => mv[2] === r && mv[3] === c);
    const isLast = lastMv && ((lastMv[0] === r && lastMv[1] === c) || (lastMv[2] === r && lastMv[3] === c));

    let bg = isLight ? "#EBECD0" : "#739552";
    if (appState.boardTheme === "wood") bg = isLight ? "#F0D9B5" : "#B58863";
    if (appState.boardTheme === "dark") bg = isLight ? "#4B5563" : "#262930";
    if (isSel || isLast) bg = isLight ? "#F5F682" : "#B9CA43";
    if (isKingChk) bg = "#E04F4F";

    sq.style.cssText = `background:${bg};display:flex;align-items:center;justify-content:center;position:relative;cursor:pointer;user-select:none;aspect-ratio:1/1;overflow:hidden;`;
    const coordColor = isLight ? (appState.boardTheme === "wood" ? "#B58863" : "#739552") : (appState.boardTheme === "wood" ? "#F0D9B5" : "#EBECD0");

    if (ci === 0) {
      const spR = document.createElement("span");
      spR.textContent = String(8 - r);
      spR.style.cssText = `position:absolute;top:2px;left:3px;font-size:10px;font-weight:800;color:${coordColor};pointer-events:none;line-height:1;z-index:1;`;
      sq.appendChild(spR);
    }
    if (ri === 7) {
      const spF = document.createElement("span");
      spF.textContent = "abcdefgh"[c];
      spF.style.cssText = `position:absolute;bottom:2px;right:3px;font-size:10px;font-weight:800;color:${coordColor};pointer-events:none;line-height:1;z-index:1;`;
      sq.appendChild(spF);
    }
    if (ch) {
      const key = (ch === ch.toUpperCase() ? "w" : "b") + ch.toUpperCase();
      const wrap = document.createElement("div");
      wrap.style.cssText = "width:84%;height:84%;display:flex;align-items:center;justify-content:center;pointer-events:none;z-index:2;";
      if (typeof SVG_PIECES !== "undefined" && SVG_PIECES[key]) {
        wrap.innerHTML = SVG_PIECES[key];
      } else {
        wrap.innerHTML = `<img src="assets/pieces/2d-matte/${key}.png" style="width:100%;height:100%;object-fit:contain">`;
      }
      sq.appendChild(wrap);
    }
    if (targetMv) {
      const dot = document.createElement("div");
      dot.style.cssText = ch
        ? "position:absolute;inset:6%;border-radius:50%;border:4px solid rgba(0,0,0,0.25);pointer-events:none;z-index:3;"
        : "width:30%;height:30%;border-radius:50%;background:rgba(0,0,0,0.22);pointer-events:none;z-index:3;";
      sq.appendChild(dot);
    }
    sq.onclick = () => tapSquare(r, c);
    board.appendChild(sq);
  }));

  let activePack = appState.hintArrow ? { options: [{ mv: appState.hintArrow }], selectedIdx: 0 } : pack;
  if (!activePack && appState.mode === 'trainer' && typeof computeCoachArrows === 'function') { try { const arr = computeCoachArrows(grid, appState.turn, []); if (arr && arr.length) activePack = { options: arr.map(a => ({ mv: [a.fromR, a.fromC, a.toR, a.toC] })), selectedIdx: 0 }; } catch(e){} }
  if (activePack && typeof buildArrowsV2 === "function") {
    try { board.insertAdjacentHTML("beforeend", buildArrowsV2(activePack)); } catch (e) {}
  }
  return board;
};

draw(); return;
      }
      if (appState.mode !== "online") pushUndoSnap(appState);
      const prevEv = typeof fastStaticEval === "function" ? fastStaticEval(appState.grid, appState.playerSide) : 0;
      const isCap = !!appState.grid[r][c], mover = appState.turn;
      stepPiece(appState.grid, mv, appState); appState.moves.push(mv);
      if (appState.mode === "online") sendOnlineV2(appState, { type: "move", mv });
      if (!appState.clockStarted) { appState.clockStarted = true; appState.lastTick = Date.now(); }
      addMoveIncrement(appState, mover); appState.selected = null; appState.turn = mover === "w" ? "b" : "w";
      makeBotReply();
      const nextLeg = validMoves(appState.grid, appState.turn, appState), chk = isKingAttackedStrict(appState.grid, appState.turn);
      V2Audio.play(chk ? "check" : (isCap ? "capture" : "move"));
      const postEv = typeof fastStaticEval === "function" ? fastStaticEval(appState.grid, appState.playerSide) : 0;
      if (typeof evaluateMoveStory === "function") lastMoveBadge = evaluateMoveStory(prevEv, postEv, chk, isCap);
      if (!nextLeg.length) {
        const sc = !chk ? 0.5 : (appState.mode === "online" ? (appState.turn !== appState.online.mySide ? 1 : 0) : (appState.turn !== appState.playerSide ? 1 : 0));
        finishV2Match(appState, sc, chk ? "Мат" : "Пат");
      } else {
        appState.pack = appState.mode === "trainer" ? buildTrainerPackV2(appState) : null;
        appState.status = appState.mode === "online" ? (appState.turn === appState.online.mySide ? "Онлайн: твій хід" : "Онлайн: хід суперника") : (chk ? "Шах! Твій хід" : "Твій хід");
      }
      
window.renderGridV2 = function(grid, dots, pack, flipped) {
  const board = document.createElement("div");
  board.style.cssText = "width:100%;max-width:410px;margin:0 auto;aspect-ratio:1/1;display:grid;grid-template-columns:repeat(8,1fr);grid-template-rows:repeat(8,1fr);border-radius:6px;overflow:hidden;position:relative;box-shadow:0 6px 20px rgba(0,0,0,0.6);border:2px solid #2D333B;background:#739552;";
  const rows = Array.from({ length: 8 }, (_, i) => (flipped ? 7 - i : i));
  const cols = Array.from({ length: 8 }, (_, i) => (flipped ? 7 - i : i));
  const lastMv = appState.moves && appState.moves.length ? appState.moves[appState.moves.length - 1] : null;
  let chkNow = false;
  try { chkNow = isKingAttackedStrict(grid, appState.turn); } catch (e) {}

  rows.forEach((r, ri) => cols.forEach((c, ci) => {
    const sq = document.createElement("div");
    const isLight = (r + c) % 2 === 0;
    const ch = grid && grid[r] ? grid[r][c] : null;
    const isKingChk = chkNow && ch && ch.toLowerCase() === "k" && ((ch === "K") === (appState.turn === "w"));
    const isSel = appState.screen === "game" && appState.selected && appState.selected[0] === r && appState.selected[1] === c;
    const targetMv = (dots || []).find(mv => mv[2] === r && mv[3] === c);
    const isLast = lastMv && ((lastMv[0] === r && lastMv[1] === c) || (lastMv[2] === r && lastMv[3] === c));

    let bg = isLight ? "#EBECD0" : "#739552";
    if (appState.boardTheme === "wood") bg = isLight ? "#F0D9B5" : "#B58863";
    if (appState.boardTheme === "dark") bg = isLight ? "#4B5563" : "#262930";
    if (isSel || isLast) bg = isLight ? "#F5F682" : "#B9CA43";
    if (isKingChk) bg = "#E04F4F";

    sq.style.cssText = `background:${bg};display:flex;align-items:center;justify-content:center;position:relative;cursor:pointer;user-select:none;aspect-ratio:1/1;overflow:hidden;`;
    const coordColor = isLight ? (appState.boardTheme === "wood" ? "#B58863" : "#739552") : (appState.boardTheme === "wood" ? "#F0D9B5" : "#EBECD0");

    if (ci === 0) {
      const spR = document.createElement("span");
      spR.textContent = String(8 - r);
      spR.style.cssText = `position:absolute;top:2px;left:3px;font-size:10px;font-weight:800;color:${coordColor};pointer-events:none;line-height:1;z-index:1;`;
      sq.appendChild(spR);
    }
    if (ri === 7) {
      const spF = document.createElement("span");
      spF.textContent = "abcdefgh"[c];
      spF.style.cssText = `position:absolute;bottom:2px;right:3px;font-size:10px;font-weight:800;color:${coordColor};pointer-events:none;line-height:1;z-index:1;`;
      sq.appendChild(spF);
    }
    if (ch) {
      const key = (ch === ch.toUpperCase() ? "w" : "b") + ch.toUpperCase();
      const wrap = document.createElement("div");
      wrap.style.cssText = "width:84%;height:84%;display:flex;align-items:center;justify-content:center;pointer-events:none;z-index:2;";
      if (typeof SVG_PIECES !== "undefined" && SVG_PIECES[key]) {
        wrap.innerHTML = SVG_PIECES[key];
      } else {
        wrap.innerHTML = `<img src="assets/pieces/2d-matte/${key}.png" style="width:100%;height:100%;object-fit:contain">`;
      }
      sq.appendChild(wrap);
    }
    if (targetMv) {
      const dot = document.createElement("div");
      dot.style.cssText = ch
        ? "position:absolute;inset:6%;border-radius:50%;border:4px solid rgba(0,0,0,0.25);pointer-events:none;z-index:3;"
        : "width:30%;height:30%;border-radius:50%;background:rgba(0,0,0,0.22);pointer-events:none;z-index:3;";
      sq.appendChild(dot);
    }
    sq.onclick = () => tapSquare(r, c);
    board.appendChild(sq);
  }));

  let activePack = appState.hintArrow ? { options: [{ mv: appState.hintArrow }], selectedIdx: 0 } : pack;
  if (!activePack && appState.mode === 'trainer' && typeof computeCoachArrows === 'function') { try { const arr = computeCoachArrows(grid, appState.turn, []); if (arr && arr.length) activePack = { options: arr.map(a => ({ mv: [a.fromR, a.fromC, a.toR, a.toC] })), selectedIdx: 0 }; } catch(e){} }
  if (activePack && typeof buildArrowsV2 === "function") {
    try { board.insertAdjacentHTML("beforeend", buildArrowsV2(activePack)); } catch (e) {}
  }
  return board;
};

draw(); return;
    }
  }
  const ch = appState.grid[r][c];
  appState.selected = ch && ((ch === ch.toUpperCase()) === (appState.turn === "w")) ? [r, c] : null;
  
window.renderGridV2 = function(grid, dots, pack, flipped) {
  const board = document.createElement("div");
  board.style.cssText = "width:100%;max-width:410px;margin:0 auto;aspect-ratio:1/1;display:grid;grid-template-columns:repeat(8,1fr);grid-template-rows:repeat(8,1fr);border-radius:6px;overflow:hidden;position:relative;box-shadow:0 6px 20px rgba(0,0,0,0.6);border:2px solid #2D333B;background:#739552;";
  const rows = Array.from({ length: 8 }, (_, i) => (flipped ? 7 - i : i));
  const cols = Array.from({ length: 8 }, (_, i) => (flipped ? 7 - i : i));
  const lastMv = appState.moves && appState.moves.length ? appState.moves[appState.moves.length - 1] : null;
  let chkNow = false;
  try { chkNow = isKingAttackedStrict(grid, appState.turn); } catch (e) {}

  rows.forEach((r, ri) => cols.forEach((c, ci) => {
    const sq = document.createElement("div");
    const isLight = (r + c) % 2 === 0;
    const ch = grid && grid[r] ? grid[r][c] : null;
    const isKingChk = chkNow && ch && ch.toLowerCase() === "k" && ((ch === "K") === (appState.turn === "w"));
    const isSel = appState.screen === "game" && appState.selected && appState.selected[0] === r && appState.selected[1] === c;
    const targetMv = (dots || []).find(mv => mv[2] === r && mv[3] === c);
    const isLast = lastMv && ((lastMv[0] === r && lastMv[1] === c) || (lastMv[2] === r && lastMv[3] === c));

    let bg = isLight ? "#EBECD0" : "#739552";
    if (appState.boardTheme === "wood") bg = isLight ? "#F0D9B5" : "#B58863";
    if (appState.boardTheme === "dark") bg = isLight ? "#4B5563" : "#262930";
    if (isSel || isLast) bg = isLight ? "#F5F682" : "#B9CA43";
    if (isKingChk) bg = "#E04F4F";

    sq.style.cssText = `background:${bg};display:flex;align-items:center;justify-content:center;position:relative;cursor:pointer;user-select:none;aspect-ratio:1/1;overflow:hidden;`;
    const coordColor = isLight ? (appState.boardTheme === "wood" ? "#B58863" : "#739552") : (appState.boardTheme === "wood" ? "#F0D9B5" : "#EBECD0");

    if (ci === 0) {
      const spR = document.createElement("span");
      spR.textContent = String(8 - r);
      spR.style.cssText = `position:absolute;top:2px;left:3px;font-size:10px;font-weight:800;color:${coordColor};pointer-events:none;line-height:1;z-index:1;`;
      sq.appendChild(spR);
    }
    if (ri === 7) {
      const spF = document.createElement("span");
      spF.textContent = "abcdefgh"[c];
      spF.style.cssText = `position:absolute;bottom:2px;right:3px;font-size:10px;font-weight:800;color:${coordColor};pointer-events:none;line-height:1;z-index:1;`;
      sq.appendChild(spF);
    }
    if (ch) {
      const key = (ch === ch.toUpperCase() ? "w" : "b") + ch.toUpperCase();
      const wrap = document.createElement("div");
      wrap.style.cssText = "width:84%;height:84%;display:flex;align-items:center;justify-content:center;pointer-events:none;z-index:2;";
      if (typeof SVG_PIECES !== "undefined" && SVG_PIECES[key]) {
        wrap.innerHTML = SVG_PIECES[key];
      } else {
        wrap.innerHTML = `<img src="assets/pieces/2d-matte/${key}.png" style="width:100%;height:100%;object-fit:contain">`;
      }
      sq.appendChild(wrap);
    }
    if (targetMv) {
      const dot = document.createElement("div");
      dot.style.cssText = ch
        ? "position:absolute;inset:6%;border-radius:50%;border:4px solid rgba(0,0,0,0.25);pointer-events:none;z-index:3;"
        : "width:30%;height:30%;border-radius:50%;background:rgba(0,0,0,0.22);pointer-events:none;z-index:3;";
      sq.appendChild(dot);
    }
    sq.onclick = () => tapSquare(r, c);
    board.appendChild(sq);
  }));

  let activePack = appState.hintArrow ? { options: [{ mv: appState.hintArrow }], selectedIdx: 0 } : pack;
  if (!activePack && appState.mode === 'trainer' && typeof computeCoachArrows === 'function') { try { const arr = computeCoachArrows(grid, appState.turn, []); if (arr && arr.length) activePack = { options: arr.map(a => ({ mv: [a.fromR, a.fromC, a.toR, a.toC] })), selectedIdx: 0 }; } catch(e){} }
  if (activePack && typeof buildArrowsV2 === "function") {
    try { board.insertAdjacentHTML("beforeend", buildArrowsV2(activePack)); } catch (e) {}
  }
  return board;
};

draw();
}

function addBtn(parent, label, primary, fn) {
  const b = document.createElement("button");
  b.type = "button"; b.className = "btn" + (primary ? " primary" : "");
  b.textContent = label; b.onclick = fn; parent.appendChild(b);
}

function draw() {
  const root = document.getElementById("app");
  if (!root) return;
  document.body.className = appState.screen === "menu" ? "is-menu" : "";
  root.innerHTML = "";
  const sc = appState.screen;

  if (sc === "menu") {
    root.innerHTML = `<h1 class="title">MATEUS CHESS</h1><p class="sub">— АКАДЕМІЯ · ТРЕНАЖЕР · ОНЛАЙН —</p>`;
    addBtn(root, "⚔️ Грати (Бот / Тренажер / Удвох)", true, () => { appState.screen = "play"; 
window.renderGridV2 = function(grid, dots, pack, flipped) {
  const board = document.createElement("div");
  board.style.cssText = "width:100%;max-width:410px;margin:0 auto;aspect-ratio:1/1;display:grid;grid-template-columns:repeat(8,1fr);grid-template-rows:repeat(8,1fr);border-radius:6px;overflow:hidden;position:relative;box-shadow:0 6px 20px rgba(0,0,0,0.6);border:2px solid #2D333B;background:#739552;";
  const rows = Array.from({ length: 8 }, (_, i) => (flipped ? 7 - i : i));
  const cols = Array.from({ length: 8 }, (_, i) => (flipped ? 7 - i : i));
  const lastMv = appState.moves && appState.moves.length ? appState.moves[appState.moves.length - 1] : null;
  let chkNow = false;
  try { chkNow = isKingAttackedStrict(grid, appState.turn); } catch (e) {}

  rows.forEach((r, ri) => cols.forEach((c, ci) => {
    const sq = document.createElement("div");
    const isLight = (r + c) % 2 === 0;
    const ch = grid && grid[r] ? grid[r][c] : null;
    const isKingChk = chkNow && ch && ch.toLowerCase() === "k" && ((ch === "K") === (appState.turn === "w"));
    const isSel = appState.screen === "game" && appState.selected && appState.selected[0] === r && appState.selected[1] === c;
    const targetMv = (dots || []).find(mv => mv[2] === r && mv[3] === c);
    const isLast = lastMv && ((lastMv[0] === r && lastMv[1] === c) || (lastMv[2] === r && lastMv[3] === c));

    let bg = isLight ? "#EBECD0" : "#739552";
    if (appState.boardTheme === "wood") bg = isLight ? "#F0D9B5" : "#B58863";
    if (appState.boardTheme === "dark") bg = isLight ? "#4B5563" : "#262930";
    if (isSel || isLast) bg = isLight ? "#F5F682" : "#B9CA43";
    if (isKingChk) bg = "#E04F4F";

    sq.style.cssText = `background:${bg};display:flex;align-items:center;justify-content:center;position:relative;cursor:pointer;user-select:none;aspect-ratio:1/1;overflow:hidden;`;
    const coordColor = isLight ? (appState.boardTheme === "wood" ? "#B58863" : "#739552") : (appState.boardTheme === "wood" ? "#F0D9B5" : "#EBECD0");

    if (ci === 0) {
      const spR = document.createElement("span");
      spR.textContent = String(8 - r);
      spR.style.cssText = `position:absolute;top:2px;left:3px;font-size:10px;font-weight:800;color:${coordColor};pointer-events:none;line-height:1;z-index:1;`;
      sq.appendChild(spR);
    }
    if (ri === 7) {
      const spF = document.createElement("span");
      spF.textContent = "abcdefgh"[c];
      spF.style.cssText = `position:absolute;bottom:2px;right:3px;font-size:10px;font-weight:800;color:${coordColor};pointer-events:none;line-height:1;z-index:1;`;
      sq.appendChild(spF);
    }
    if (ch) {
      const key = (ch === ch.toUpperCase() ? "w" : "b") + ch.toUpperCase();
      const wrap = document.createElement("div");
      wrap.style.cssText = "width:84%;height:84%;display:flex;align-items:center;justify-content:center;pointer-events:none;z-index:2;";
      if (typeof SVG_PIECES !== "undefined" && SVG_PIECES[key]) {
        wrap.innerHTML = SVG_PIECES[key];
      } else {
        wrap.innerHTML = `<img src="assets/pieces/2d-matte/${key}.png" style="width:100%;height:100%;object-fit:contain">`;
      }
      sq.appendChild(wrap);
    }
    if (targetMv) {
      const dot = document.createElement("div");
      dot.style.cssText = ch
        ? "position:absolute;inset:6%;border-radius:50%;border:4px solid rgba(0,0,0,0.25);pointer-events:none;z-index:3;"
        : "width:30%;height:30%;border-radius:50%;background:rgba(0,0,0,0.22);pointer-events:none;z-index:3;";
      sq.appendChild(dot);
    }
    sq.onclick = () => tapSquare(r, c);
    board.appendChild(sq);
  }));

  let activePack = appState.hintArrow ? { options: [{ mv: appState.hintArrow }], selectedIdx: 0 } : pack;
  if (!activePack && appState.mode === 'trainer' && typeof computeCoachArrows === 'function') { try { const arr = computeCoachArrows(grid, appState.turn, []); if (arr && arr.length) activePack = { options: arr.map(a => ({ mv: [a.fromR, a.fromC, a.toR, a.toC] })), selectedIdx: 0 }; } catch(e){} }
  if (activePack && typeof buildArrowsV2 === "function") {
    try { board.insertAdjacentHTML("beforeend", buildArrowsV2(activePack)); } catch (e) {}
  }
  return board;
};

draw(); });
    addBtn(root, "🌐 Онлайн гра з другом (1×1)", false, () => { appState.screen = "online"; 
window.renderGridV2 = function(grid, dots, pack, flipped) {
  const board = document.createElement("div");
  board.style.cssText = "width:100%;max-width:410px;margin:0 auto;aspect-ratio:1/1;display:grid;grid-template-columns:repeat(8,1fr);grid-template-rows:repeat(8,1fr);border-radius:6px;overflow:hidden;position:relative;box-shadow:0 6px 20px rgba(0,0,0,0.6);border:2px solid #2D333B;background:#739552;";
  const rows = Array.from({ length: 8 }, (_, i) => (flipped ? 7 - i : i));
  const cols = Array.from({ length: 8 }, (_, i) => (flipped ? 7 - i : i));
  const lastMv = appState.moves && appState.moves.length ? appState.moves[appState.moves.length - 1] : null;
  let chkNow = false;
  try { chkNow = isKingAttackedStrict(grid, appState.turn); } catch (e) {}

  rows.forEach((r, ri) => cols.forEach((c, ci) => {
    const sq = document.createElement("div");
    const isLight = (r + c) % 2 === 0;
    const ch = grid && grid[r] ? grid[r][c] : null;
    const isKingChk = chkNow && ch && ch.toLowerCase() === "k" && ((ch === "K") === (appState.turn === "w"));
    const isSel = appState.screen === "game" && appState.selected && appState.selected[0] === r && appState.selected[1] === c;
    const targetMv = (dots || []).find(mv => mv[2] === r && mv[3] === c);
    const isLast = lastMv && ((lastMv[0] === r && lastMv[1] === c) || (lastMv[2] === r && lastMv[3] === c));

    let bg = isLight ? "#EBECD0" : "#739552";
    if (appState.boardTheme === "wood") bg = isLight ? "#F0D9B5" : "#B58863";
    if (appState.boardTheme === "dark") bg = isLight ? "#4B5563" : "#262930";
    if (isSel || isLast) bg = isLight ? "#F5F682" : "#B9CA43";
    if (isKingChk) bg = "#E04F4F";

    sq.style.cssText = `background:${bg};display:flex;align-items:center;justify-content:center;position:relative;cursor:pointer;user-select:none;aspect-ratio:1/1;overflow:hidden;`;
    const coordColor = isLight ? (appState.boardTheme === "wood" ? "#B58863" : "#739552") : (appState.boardTheme === "wood" ? "#F0D9B5" : "#EBECD0");

    if (ci === 0) {
      const spR = document.createElement("span");
      spR.textContent = String(8 - r);
      spR.style.cssText = `position:absolute;top:2px;left:3px;font-size:10px;font-weight:800;color:${coordColor};pointer-events:none;line-height:1;z-index:1;`;
      sq.appendChild(spR);
    }
    if (ri === 7) {
      const spF = document.createElement("span");
      spF.textContent = "abcdefgh"[c];
      spF.style.cssText = `position:absolute;bottom:2px;right:3px;font-size:10px;font-weight:800;color:${coordColor};pointer-events:none;line-height:1;z-index:1;`;
      sq.appendChild(spF);
    }
    if (ch) {
      const key = (ch === ch.toUpperCase() ? "w" : "b") + ch.toUpperCase();
      const wrap = document.createElement("div");
      wrap.style.cssText = "width:84%;height:84%;display:flex;align-items:center;justify-content:center;pointer-events:none;z-index:2;";
      if (typeof SVG_PIECES !== "undefined" && SVG_PIECES[key]) {
        wrap.innerHTML = SVG_PIECES[key];
      } else {
        wrap.innerHTML = `<img src="assets/pieces/2d-matte/${key}.png" style="width:100%;height:100%;object-fit:contain">`;
      }
      sq.appendChild(wrap);
    }
    if (targetMv) {
      const dot = document.createElement("div");
      dot.style.cssText = ch
        ? "position:absolute;inset:6%;border-radius:50%;border:4px solid rgba(0,0,0,0.25);pointer-events:none;z-index:3;"
        : "width:30%;height:30%;border-radius:50%;background:rgba(0,0,0,0.22);pointer-events:none;z-index:3;";
      sq.appendChild(dot);
    }
    sq.onclick = () => tapSquare(r, c);
    board.appendChild(sq);
  }));

  let activePack = appState.hintArrow ? { options: [{ mv: appState.hintArrow }], selectedIdx: 0 } : pack;
  if (!activePack && appState.mode === 'trainer' && typeof computeCoachArrows === 'function') { try { const arr = computeCoachArrows(grid, appState.turn, []); if (arr && arr.length) activePack = { options: arr.map(a => ({ mv: [a.fromR, a.fromC, a.toR, a.toC] })), selectedIdx: 0 }; } catch(e){} }
  if (activePack && typeof buildArrowsV2 === "function") {
    try { board.insertAdjacentHTML("beforeend", buildArrowsV2(activePack)); } catch (e) {}
  }
  return board;
};

draw(); });
    addBtn(root, `🎓 Академія: Уроки (${appState.lessonsDone}/${ACADEMY_LESSONS.length})`, false, () => { appState.screen = "academy"; 
window.renderGridV2 = function(grid, dots, pack, flipped) {
  const board = document.createElement("div");
  board.style.cssText = "width:100%;max-width:410px;margin:0 auto;aspect-ratio:1/1;display:grid;grid-template-columns:repeat(8,1fr);grid-template-rows:repeat(8,1fr);border-radius:6px;overflow:hidden;position:relative;box-shadow:0 6px 20px rgba(0,0,0,0.6);border:2px solid #2D333B;background:#739552;";
  const rows = Array.from({ length: 8 }, (_, i) => (flipped ? 7 - i : i));
  const cols = Array.from({ length: 8 }, (_, i) => (flipped ? 7 - i : i));
  const lastMv = appState.moves && appState.moves.length ? appState.moves[appState.moves.length - 1] : null;
  let chkNow = false;
  try { chkNow = isKingAttackedStrict(grid, appState.turn); } catch (e) {}

  rows.forEach((r, ri) => cols.forEach((c, ci) => {
    const sq = document.createElement("div");
    const isLight = (r + c) % 2 === 0;
    const ch = grid && grid[r] ? grid[r][c] : null;
    const isKingChk = chkNow && ch && ch.toLowerCase() === "k" && ((ch === "K") === (appState.turn === "w"));
    const isSel = appState.screen === "game" && appState.selected && appState.selected[0] === r && appState.selected[1] === c;
    const targetMv = (dots || []).find(mv => mv[2] === r && mv[3] === c);
    const isLast = lastMv && ((lastMv[0] === r && lastMv[1] === c) || (lastMv[2] === r && lastMv[3] === c));

    let bg = isLight ? "#EBECD0" : "#739552";
    if (appState.boardTheme === "wood") bg = isLight ? "#F0D9B5" : "#B58863";
    if (appState.boardTheme === "dark") bg = isLight ? "#4B5563" : "#262930";
    if (isSel || isLast) bg = isLight ? "#F5F682" : "#B9CA43";
    if (isKingChk) bg = "#E04F4F";

    sq.style.cssText = `background:${bg};display:flex;align-items:center;justify-content:center;position:relative;cursor:pointer;user-select:none;aspect-ratio:1/1;overflow:hidden;`;
    const coordColor = isLight ? (appState.boardTheme === "wood" ? "#B58863" : "#739552") : (appState.boardTheme === "wood" ? "#F0D9B5" : "#EBECD0");

    if (ci === 0) {
      const spR = document.createElement("span");
      spR.textContent = String(8 - r);
      spR.style.cssText = `position:absolute;top:2px;left:3px;font-size:10px;font-weight:800;color:${coordColor};pointer-events:none;line-height:1;z-index:1;`;
      sq.appendChild(spR);
    }
    if (ri === 7) {
      const spF = document.createElement("span");
      spF.textContent = "abcdefgh"[c];
      spF.style.cssText = `position:absolute;bottom:2px;right:3px;font-size:10px;font-weight:800;color:${coordColor};pointer-events:none;line-height:1;z-index:1;`;
      sq.appendChild(spF);
    }
    if (ch) {
      const key = (ch === ch.toUpperCase() ? "w" : "b") + ch.toUpperCase();
      const wrap = document.createElement("div");
      wrap.style.cssText = "width:84%;height:84%;display:flex;align-items:center;justify-content:center;pointer-events:none;z-index:2;";
      if (typeof SVG_PIECES !== "undefined" && SVG_PIECES[key]) {
        wrap.innerHTML = SVG_PIECES[key];
      } else {
        wrap.innerHTML = `<img src="assets/pieces/2d-matte/${key}.png" style="width:100%;height:100%;object-fit:contain">`;
      }
      sq.appendChild(wrap);
    }
    if (targetMv) {
      const dot = document.createElement("div");
      dot.style.cssText = ch
        ? "position:absolute;inset:6%;border-radius:50%;border:4px solid rgba(0,0,0,0.25);pointer-events:none;z-index:3;"
        : "width:30%;height:30%;border-radius:50%;background:rgba(0,0,0,0.22);pointer-events:none;z-index:3;";
      sq.appendChild(dot);
    }
    sq.onclick = () => tapSquare(r, c);
    board.appendChild(sq);
  }));

  let activePack = appState.hintArrow ? { options: [{ mv: appState.hintArrow }], selectedIdx: 0 } : pack;
  if (!activePack && appState.mode === 'trainer' && typeof computeCoachArrows === 'function') { try { const arr = computeCoachArrows(grid, appState.turn, []); if (arr && arr.length) activePack = { options: arr.map(a => ({ mv: [a.fromR, a.fromC, a.toR, a.toC] })), selectedIdx: 0 }; } catch(e){} }
  if (activePack && typeof buildArrowsV2 === "function") {
    try { board.insertAdjacentHTML("beforeend", buildArrowsV2(activePack)); } catch (e) {}
  }
  return board;
};

draw(); });
    addBtn(root, "📘 База дебютів (Розіграти)", false, () => { appState.screen = "theory"; 
window.renderGridV2 = function(grid, dots, pack, flipped) {
  const board = document.createElement("div");
  board.style.cssText = "width:100%;max-width:410px;margin:0 auto;aspect-ratio:1/1;display:grid;grid-template-columns:repeat(8,1fr);grid-template-rows:repeat(8,1fr);border-radius:6px;overflow:hidden;position:relative;box-shadow:0 6px 20px rgba(0,0,0,0.6);border:2px solid #2D333B;background:#739552;";
  const rows = Array.from({ length: 8 }, (_, i) => (flipped ? 7 - i : i));
  const cols = Array.from({ length: 8 }, (_, i) => (flipped ? 7 - i : i));
  const lastMv = appState.moves && appState.moves.length ? appState.moves[appState.moves.length - 1] : null;
  let chkNow = false;
  try { chkNow = isKingAttackedStrict(grid, appState.turn); } catch (e) {}

  rows.forEach((r, ri) => cols.forEach((c, ci) => {
    const sq = document.createElement("div");
    const isLight = (r + c) % 2 === 0;
    const ch = grid && grid[r] ? grid[r][c] : null;
    const isKingChk = chkNow && ch && ch.toLowerCase() === "k" && ((ch === "K") === (appState.turn === "w"));
    const isSel = appState.screen === "game" && appState.selected && appState.selected[0] === r && appState.selected[1] === c;
    const targetMv = (dots || []).find(mv => mv[2] === r && mv[3] === c);
    const isLast = lastMv && ((lastMv[0] === r && lastMv[1] === c) || (lastMv[2] === r && lastMv[3] === c));

    let bg = isLight ? "#EBECD0" : "#739552";
    if (appState.boardTheme === "wood") bg = isLight ? "#F0D9B5" : "#B58863";
    if (appState.boardTheme === "dark") bg = isLight ? "#4B5563" : "#262930";
    if (isSel || isLast) bg = isLight ? "#F5F682" : "#B9CA43";
    if (isKingChk) bg = "#E04F4F";

    sq.style.cssText = `background:${bg};display:flex;align-items:center;justify-content:center;position:relative;cursor:pointer;user-select:none;aspect-ratio:1/1;overflow:hidden;`;
    const coordColor = isLight ? (appState.boardTheme === "wood" ? "#B58863" : "#739552") : (appState.boardTheme === "wood" ? "#F0D9B5" : "#EBECD0");

    if (ci === 0) {
      const spR = document.createElement("span");
      spR.textContent = String(8 - r);
      spR.style.cssText = `position:absolute;top:2px;left:3px;font-size:10px;font-weight:800;color:${coordColor};pointer-events:none;line-height:1;z-index:1;`;
      sq.appendChild(spR);
    }
    if (ri === 7) {
      const spF = document.createElement("span");
      spF.textContent = "abcdefgh"[c];
      spF.style.cssText = `position:absolute;bottom:2px;right:3px;font-size:10px;font-weight:800;color:${coordColor};pointer-events:none;line-height:1;z-index:1;`;
      sq.appendChild(spF);
    }
    if (ch) {
      const key = (ch === ch.toUpperCase() ? "w" : "b") + ch.toUpperCase();
      const wrap = document.createElement("div");
      wrap.style.cssText = "width:84%;height:84%;display:flex;align-items:center;justify-content:center;pointer-events:none;z-index:2;";
      if (typeof SVG_PIECES !== "undefined" && SVG_PIECES[key]) {
        wrap.innerHTML = SVG_PIECES[key];
      } else {
        wrap.innerHTML = `<img src="assets/pieces/2d-matte/${key}.png" style="width:100%;height:100%;object-fit:contain">`;
      }
      sq.appendChild(wrap);
    }
    if (targetMv) {
      const dot = document.createElement("div");
      dot.style.cssText = ch
        ? "position:absolute;inset:6%;border-radius:50%;border:4px solid rgba(0,0,0,0.25);pointer-events:none;z-index:3;"
        : "width:30%;height:30%;border-radius:50%;background:rgba(0,0,0,0.22);pointer-events:none;z-index:3;";
      sq.appendChild(dot);
    }
    sq.onclick = () => tapSquare(r, c);
    board.appendChild(sq);
  }));

  let activePack = appState.hintArrow ? { options: [{ mv: appState.hintArrow }], selectedIdx: 0 } : pack;
  if (!activePack && appState.mode === 'trainer' && typeof computeCoachArrows === 'function') { try { const arr = computeCoachArrows(grid, appState.turn, []); if (arr && arr.length) activePack = { options: arr.map(a => ({ mv: [a.fromR, a.fromC, a.toR, a.toC] })), selectedIdx: 0 }; } catch(e){} }
  if (activePack && typeof buildArrowsV2 === "function") {
    try { board.insertAdjacentHTML("beforeend", buildArrowsV2(activePack)); } catch (e) {}
  }
  return board;
};

draw(); });
    addBtn(root, "🏆 Профіль та рейтинг ELO", false, () => { appState.screen = "profile"; 
window.renderGridV2 = function(grid, dots, pack, flipped) {
  const board = document.createElement("div");
  board.style.cssText = "width:100%;max-width:410px;margin:0 auto;aspect-ratio:1/1;display:grid;grid-template-columns:repeat(8,1fr);grid-template-rows:repeat(8,1fr);border-radius:6px;overflow:hidden;position:relative;box-shadow:0 6px 20px rgba(0,0,0,0.6);border:2px solid #2D333B;background:#739552;";
  const rows = Array.from({ length: 8 }, (_, i) => (flipped ? 7 - i : i));
  const cols = Array.from({ length: 8 }, (_, i) => (flipped ? 7 - i : i));
  const lastMv = appState.moves && appState.moves.length ? appState.moves[appState.moves.length - 1] : null;
  let chkNow = false;
  try { chkNow = isKingAttackedStrict(grid, appState.turn); } catch (e) {}

  rows.forEach((r, ri) => cols.forEach((c, ci) => {
    const sq = document.createElement("div");
    const isLight = (r + c) % 2 === 0;
    const ch = grid && grid[r] ? grid[r][c] : null;
    const isKingChk = chkNow && ch && ch.toLowerCase() === "k" && ((ch === "K") === (appState.turn === "w"));
    const isSel = appState.screen === "game" && appState.selected && appState.selected[0] === r && appState.selected[1] === c;
    const targetMv = (dots || []).find(mv => mv[2] === r && mv[3] === c);
    const isLast = lastMv && ((lastMv[0] === r && lastMv[1] === c) || (lastMv[2] === r && lastMv[3] === c));

    let bg = isLight ? "#EBECD0" : "#739552";
    if (appState.boardTheme === "wood") bg = isLight ? "#F0D9B5" : "#B58863";
    if (appState.boardTheme === "dark") bg = isLight ? "#4B5563" : "#262930";
    if (isSel || isLast) bg = isLight ? "#F5F682" : "#B9CA43";
    if (isKingChk) bg = "#E04F4F";

    sq.style.cssText = `background:${bg};display:flex;align-items:center;justify-content:center;position:relative;cursor:pointer;user-select:none;aspect-ratio:1/1;overflow:hidden;`;
    const coordColor = isLight ? (appState.boardTheme === "wood" ? "#B58863" : "#739552") : (appState.boardTheme === "wood" ? "#F0D9B5" : "#EBECD0");

    if (ci === 0) {
      const spR = document.createElement("span");
      spR.textContent = String(8 - r);
      spR.style.cssText = `position:absolute;top:2px;left:3px;font-size:10px;font-weight:800;color:${coordColor};pointer-events:none;line-height:1;z-index:1;`;
      sq.appendChild(spR);
    }
    if (ri === 7) {
      const spF = document.createElement("span");
      spF.textContent = "abcdefgh"[c];
      spF.style.cssText = `position:absolute;bottom:2px;right:3px;font-size:10px;font-weight:800;color:${coordColor};pointer-events:none;line-height:1;z-index:1;`;
      sq.appendChild(spF);
    }
    if (ch) {
      const key = (ch === ch.toUpperCase() ? "w" : "b") + ch.toUpperCase();
      const wrap = document.createElement("div");
      wrap.style.cssText = "width:84%;height:84%;display:flex;align-items:center;justify-content:center;pointer-events:none;z-index:2;";
      if (typeof SVG_PIECES !== "undefined" && SVG_PIECES[key]) {
        wrap.innerHTML = SVG_PIECES[key];
      } else {
        wrap.innerHTML = `<img src="assets/pieces/2d-matte/${key}.png" style="width:100%;height:100%;object-fit:contain">`;
      }
      sq.appendChild(wrap);
    }
    if (targetMv) {
      const dot = document.createElement("div");
      dot.style.cssText = ch
        ? "position:absolute;inset:6%;border-radius:50%;border:4px solid rgba(0,0,0,0.25);pointer-events:none;z-index:3;"
        : "width:30%;height:30%;border-radius:50%;background:rgba(0,0,0,0.22);pointer-events:none;z-index:3;";
      sq.appendChild(dot);
    }
    sq.onclick = () => tapSquare(r, c);
    board.appendChild(sq);
  }));

  let activePack = appState.hintArrow ? { options: [{ mv: appState.hintArrow }], selectedIdx: 0 } : pack;
  if (!activePack && appState.mode === 'trainer' && typeof computeCoachArrows === 'function') { try { const arr = computeCoachArrows(grid, appState.turn, []); if (arr && arr.length) activePack = { options: arr.map(a => ({ mv: [a.fromR, a.fromC, a.toR, a.toC] })), selectedIdx: 0 }; } catch(e){} }
  if (activePack && typeof buildArrowsV2 === "function") {
    try { board.insertAdjacentHTML("beforeend", buildArrowsV2(activePack)); } catch (e) {}
  }
  return board;
};

draw(); });
  } else if (sc === "play") {
    root.innerHTML = `<h1 class="title">НАЛАШТУВАННЯ ГРИ</h1><p class="sub">— РІВЕНЬ БОТА · ДЕБЮТ · ДОШКА —</p>`;
    const lvlBox = document.createElement("div"); lvlBox.className = "tc-box";
    lvlBox.innerHTML = `<div class="tc-lbl">Сила суперника (від Новачка до Профі)</div>`;
    const topGrid = document.createElement("div"); topGrid.className = "tr-grid";
    BOT_LEVELS_V2.forEach(l => {
      const p = document.createElement("button"); p.type = "button";
      p.className = "tc-pill" + (appState.botLevel === l.id ? " on" : "");
      p.textContent = l.label; p.onclick = () => { appState.botLevel = l.id; 
window.renderGridV2 = function(grid, dots, pack, flipped) {
  const board = document.createElement("div");
  board.style.cssText = "width:100%;max-width:410px;margin:0 auto;aspect-ratio:1/1;display:grid;grid-template-columns:repeat(8,1fr);grid-template-rows:repeat(8,1fr);border-radius:6px;overflow:hidden;position:relative;box-shadow:0 6px 20px rgba(0,0,0,0.6);border:2px solid #2D333B;background:#739552;";
  const rows = Array.from({ length: 8 }, (_, i) => (flipped ? 7 - i : i));
  const cols = Array.from({ length: 8 }, (_, i) => (flipped ? 7 - i : i));
  const lastMv = appState.moves && appState.moves.length ? appState.moves[appState.moves.length - 1] : null;
  let chkNow = false;
  try { chkNow = isKingAttackedStrict(grid, appState.turn); } catch (e) {}

  rows.forEach((r, ri) => cols.forEach((c, ci) => {
    const sq = document.createElement("div");
    const isLight = (r + c) % 2 === 0;
    const ch = grid && grid[r] ? grid[r][c] : null;
    const isKingChk = chkNow && ch && ch.toLowerCase() === "k" && ((ch === "K") === (appState.turn === "w"));
    const isSel = appState.screen === "game" && appState.selected && appState.selected[0] === r && appState.selected[1] === c;
    const targetMv = (dots || []).find(mv => mv[2] === r && mv[3] === c);
    const isLast = lastMv && ((lastMv[0] === r && lastMv[1] === c) || (lastMv[2] === r && lastMv[3] === c));

    let bg = isLight ? "#EBECD0" : "#739552";
    if (appState.boardTheme === "wood") bg = isLight ? "#F0D9B5" : "#B58863";
    if (appState.boardTheme === "dark") bg = isLight ? "#4B5563" : "#262930";
    if (isSel || isLast) bg = isLight ? "#F5F682" : "#B9CA43";
    if (isKingChk) bg = "#E04F4F";

    sq.style.cssText = `background:${bg};display:flex;align-items:center;justify-content:center;position:relative;cursor:pointer;user-select:none;aspect-ratio:1/1;overflow:hidden;`;
    const coordColor = isLight ? (appState.boardTheme === "wood" ? "#B58863" : "#739552") : (appState.boardTheme === "wood" ? "#F0D9B5" : "#EBECD0");

    if (ci === 0) {
      const spR = document.createElement("span");
      spR.textContent = String(8 - r);
      spR.style.cssText = `position:absolute;top:2px;left:3px;font-size:10px;font-weight:800;color:${coordColor};pointer-events:none;line-height:1;z-index:1;`;
      sq.appendChild(spR);
    }
    if (ri === 7) {
      const spF = document.createElement("span");
      spF.textContent = "abcdefgh"[c];
      spF.style.cssText = `position:absolute;bottom:2px;right:3px;font-size:10px;font-weight:800;color:${coordColor};pointer-events:none;line-height:1;z-index:1;`;
      sq.appendChild(spF);
    }
    if (ch) {
      const key = (ch === ch.toUpperCase() ? "w" : "b") + ch.toUpperCase();
      const wrap = document.createElement("div");
      wrap.style.cssText = "width:84%;height:84%;display:flex;align-items:center;justify-content:center;pointer-events:none;z-index:2;";
      if (typeof SVG_PIECES !== "undefined" && SVG_PIECES[key]) {
        wrap.innerHTML = SVG_PIECES[key];
      } else {
        wrap.innerHTML = `<img src="assets/pieces/2d-matte/${key}.png" style="width:100%;height:100%;object-fit:contain">`;
      }
      sq.appendChild(wrap);
    }
    if (targetMv) {
      const dot = document.createElement("div");
      dot.style.cssText = ch
        ? "position:absolute;inset:6%;border-radius:50%;border:4px solid rgba(0,0,0,0.25);pointer-events:none;z-index:3;"
        : "width:30%;height:30%;border-radius:50%;background:rgba(0,0,0,0.22);pointer-events:none;z-index:3;";
      sq.appendChild(dot);
    }
    sq.onclick = () => tapSquare(r, c);
    board.appendChild(sq);
  }));

  let activePack = appState.hintArrow ? { options: [{ mv: appState.hintArrow }], selectedIdx: 0 } : pack;
  if (!activePack && appState.mode === 'trainer' && typeof computeCoachArrows === 'function') { try { const arr = computeCoachArrows(grid, appState.turn, []); if (arr && arr.length) activePack = { options: arr.map(a => ({ mv: [a.fromR, a.fromC, a.toR, a.toC] })), selectedIdx: 0 }; } catch(e){} }
  if (activePack && typeof buildArrowsV2 === "function") {
    try { board.insertAdjacentHTML("beforeend", buildArrowsV2(activePack)); } catch (e) {}
  }
  return board;
};

draw(); };
      topGrid.appendChild(p);
    });
    lvlBox.appendChild(topGrid); root.appendChild(lvlBox);

    const opBox = document.createElement("div"); opBox.className = "tc-box";
    opBox.innerHTML = `<div class="tc-lbl">Почати з дебюту</div>`;
    const opGrid = document.createElement("div"); opGrid.className = "tr-grid";
    PRE_OPENINGS.forEach(o => {
      const b = document.createElement("button"); b.type = "button";
      b.className = "tc-pill" + (appState.preOpening === o.id ? " on" : "");
      b.textContent = o.name; b.onclick = () => { appState.preOpening = o.id; 
window.renderGridV2 = function(grid, dots, pack, flipped) {
  const board = document.createElement("div");
  board.style.cssText = "width:100%;max-width:410px;margin:0 auto;aspect-ratio:1/1;display:grid;grid-template-columns:repeat(8,1fr);grid-template-rows:repeat(8,1fr);border-radius:6px;overflow:hidden;position:relative;box-shadow:0 6px 20px rgba(0,0,0,0.6);border:2px solid #2D333B;background:#739552;";
  const rows = Array.from({ length: 8 }, (_, i) => (flipped ? 7 - i : i));
  const cols = Array.from({ length: 8 }, (_, i) => (flipped ? 7 - i : i));
  const lastMv = appState.moves && appState.moves.length ? appState.moves[appState.moves.length - 1] : null;
  let chkNow = false;
  try { chkNow = isKingAttackedStrict(grid, appState.turn); } catch (e) {}

  rows.forEach((r, ri) => cols.forEach((c, ci) => {
    const sq = document.createElement("div");
    const isLight = (r + c) % 2 === 0;
    const ch = grid && grid[r] ? grid[r][c] : null;
    const isKingChk = chkNow && ch && ch.toLowerCase() === "k" && ((ch === "K") === (appState.turn === "w"));
    const isSel = appState.screen === "game" && appState.selected && appState.selected[0] === r && appState.selected[1] === c;
    const targetMv = (dots || []).find(mv => mv[2] === r && mv[3] === c);
    const isLast = lastMv && ((lastMv[0] === r && lastMv[1] === c) || (lastMv[2] === r && lastMv[3] === c));

    let bg = isLight ? "#EBECD0" : "#739552";
    if (appState.boardTheme === "wood") bg = isLight ? "#F0D9B5" : "#B58863";
    if (appState.boardTheme === "dark") bg = isLight ? "#4B5563" : "#262930";
    if (isSel || isLast) bg = isLight ? "#F5F682" : "#B9CA43";
    if (isKingChk) bg = "#E04F4F";

    sq.style.cssText = `background:${bg};display:flex;align-items:center;justify-content:center;position:relative;cursor:pointer;user-select:none;aspect-ratio:1/1;overflow:hidden;`;
    const coordColor = isLight ? (appState.boardTheme === "wood" ? "#B58863" : "#739552") : (appState.boardTheme === "wood" ? "#F0D9B5" : "#EBECD0");

    if (ci === 0) {
      const spR = document.createElement("span");
      spR.textContent = String(8 - r);
      spR.style.cssText = `position:absolute;top:2px;left:3px;font-size:10px;font-weight:800;color:${coordColor};pointer-events:none;line-height:1;z-index:1;`;
      sq.appendChild(spR);
    }
    if (ri === 7) {
      const spF = document.createElement("span");
      spF.textContent = "abcdefgh"[c];
      spF.style.cssText = `position:absolute;bottom:2px;right:3px;font-size:10px;font-weight:800;color:${coordColor};pointer-events:none;line-height:1;z-index:1;`;
      sq.appendChild(spF);
    }
    if (ch) {
      const key = (ch === ch.toUpperCase() ? "w" : "b") + ch.toUpperCase();
      const wrap = document.createElement("div");
      wrap.style.cssText = "width:84%;height:84%;display:flex;align-items:center;justify-content:center;pointer-events:none;z-index:2;";
      if (typeof SVG_PIECES !== "undefined" && SVG_PIECES[key]) {
        wrap.innerHTML = SVG_PIECES[key];
      } else {
        wrap.innerHTML = `<img src="assets/pieces/2d-matte/${key}.png" style="width:100%;height:100%;object-fit:contain">`;
      }
      sq.appendChild(wrap);
    }
    if (targetMv) {
      const dot = document.createElement("div");
      dot.style.cssText = ch
        ? "position:absolute;inset:6%;border-radius:50%;border:4px solid rgba(0,0,0,0.25);pointer-events:none;z-index:3;"
        : "width:30%;height:30%;border-radius:50%;background:rgba(0,0,0,0.22);pointer-events:none;z-index:3;";
      sq.appendChild(dot);
    }
    sq.onclick = () => tapSquare(r, c);
    board.appendChild(sq);
  }));

  let activePack = appState.hintArrow ? { options: [{ mv: appState.hintArrow }], selectedIdx: 0 } : pack;
  if (!activePack && appState.mode === 'trainer' && typeof computeCoachArrows === 'function') { try { const arr = computeCoachArrows(grid, appState.turn, []); if (arr && arr.length) activePack = { options: arr.map(a => ({ mv: [a.fromR, a.fromC, a.toR, a.toC] })), selectedIdx: 0 }; } catch(e){} }
  if (activePack && typeof buildArrowsV2 === "function") {
    try { board.insertAdjacentHTML("beforeend", buildArrowsV2(activePack)); } catch (e) {}
  }
  return board;
};

draw(); };
      opGrid.appendChild(b);
    });
    opBox.appendChild(opGrid); root.appendChild(opBox);

    const sideRow = document.createElement("div"); sideRow.className = "tc-grid";
    addBtn(sideRow, "За білих", appState.playerSide === "w", () => { appState.playerSide = "w"; 
window.renderGridV2 = function(grid, dots, pack, flipped) {
  const board = document.createElement("div");
  board.style.cssText = "width:100%;max-width:410px;margin:0 auto;aspect-ratio:1/1;display:grid;grid-template-columns:repeat(8,1fr);grid-template-rows:repeat(8,1fr);border-radius:6px;overflow:hidden;position:relative;box-shadow:0 6px 20px rgba(0,0,0,0.6);border:2px solid #2D333B;background:#739552;";
  const rows = Array.from({ length: 8 }, (_, i) => (flipped ? 7 - i : i));
  const cols = Array.from({ length: 8 }, (_, i) => (flipped ? 7 - i : i));
  const lastMv = appState.moves && appState.moves.length ? appState.moves[appState.moves.length - 1] : null;
  let chkNow = false;
  try { chkNow = isKingAttackedStrict(grid, appState.turn); } catch (e) {}

  rows.forEach((r, ri) => cols.forEach((c, ci) => {
    const sq = document.createElement("div");
    const isLight = (r + c) % 2 === 0;
    const ch = grid && grid[r] ? grid[r][c] : null;
    const isKingChk = chkNow && ch && ch.toLowerCase() === "k" && ((ch === "K") === (appState.turn === "w"));
    const isSel = appState.screen === "game" && appState.selected && appState.selected[0] === r && appState.selected[1] === c;
    const targetMv = (dots || []).find(mv => mv[2] === r && mv[3] === c);
    const isLast = lastMv && ((lastMv[0] === r && lastMv[1] === c) || (lastMv[2] === r && lastMv[3] === c));

    let bg = isLight ? "#EBECD0" : "#739552";
    if (appState.boardTheme === "wood") bg = isLight ? "#F0D9B5" : "#B58863";
    if (appState.boardTheme === "dark") bg = isLight ? "#4B5563" : "#262930";
    if (isSel || isLast) bg = isLight ? "#F5F682" : "#B9CA43";
    if (isKingChk) bg = "#E04F4F";

    sq.style.cssText = `background:${bg};display:flex;align-items:center;justify-content:center;position:relative;cursor:pointer;user-select:none;aspect-ratio:1/1;overflow:hidden;`;
    const coordColor = isLight ? (appState.boardTheme === "wood" ? "#B58863" : "#739552") : (appState.boardTheme === "wood" ? "#F0D9B5" : "#EBECD0");

    if (ci === 0) {
      const spR = document.createElement("span");
      spR.textContent = String(8 - r);
      spR.style.cssText = `position:absolute;top:2px;left:3px;font-size:10px;font-weight:800;color:${coordColor};pointer-events:none;line-height:1;z-index:1;`;
      sq.appendChild(spR);
    }
    if (ri === 7) {
      const spF = document.createElement("span");
      spF.textContent = "abcdefgh"[c];
      spF.style.cssText = `position:absolute;bottom:2px;right:3px;font-size:10px;font-weight:800;color:${coordColor};pointer-events:none;line-height:1;z-index:1;`;
      sq.appendChild(spF);
    }
    if (ch) {
      const key = (ch === ch.toUpperCase() ? "w" : "b") + ch.toUpperCase();
      const wrap = document.createElement("div");
      wrap.style.cssText = "width:84%;height:84%;display:flex;align-items:center;justify-content:center;pointer-events:none;z-index:2;";
      if (typeof SVG_PIECES !== "undefined" && SVG_PIECES[key]) {
        wrap.innerHTML = SVG_PIECES[key];
      } else {
        wrap.innerHTML = `<img src="assets/pieces/2d-matte/${key}.png" style="width:100%;height:100%;object-fit:contain">`;
      }
      sq.appendChild(wrap);
    }
    if (targetMv) {
      const dot = document.createElement("div");
      dot.style.cssText = ch
        ? "position:absolute;inset:6%;border-radius:50%;border:4px solid rgba(0,0,0,0.25);pointer-events:none;z-index:3;"
        : "width:30%;height:30%;border-radius:50%;background:rgba(0,0,0,0.22);pointer-events:none;z-index:3;";
      sq.appendChild(dot);
    }
    sq.onclick = () => tapSquare(r, c);
    board.appendChild(sq);
  }));

  let activePack = appState.hintArrow ? { options: [{ mv: appState.hintArrow }], selectedIdx: 0 } : pack;
  if (!activePack && appState.mode === 'trainer' && typeof computeCoachArrows === 'function') { try { const arr = computeCoachArrows(grid, appState.turn, []); if (arr && arr.length) activePack = { options: arr.map(a => ({ mv: [a.fromR, a.fromC, a.toR, a.toC] })), selectedIdx: 0 }; } catch(e){} }
  if (activePack && typeof buildArrowsV2 === "function") {
    try { board.insertAdjacentHTML("beforeend", buildArrowsV2(activePack)); } catch (e) {}
  }
  return board;
};

draw(); });
    addBtn(sideRow, "За чорних", appState.playerSide === "b", () => { appState.playerSide = "b"; 
window.renderGridV2 = function(grid, dots, pack, flipped) {
  const board = document.createElement("div");
  board.style.cssText = "width:100%;max-width:410px;margin:0 auto;aspect-ratio:1/1;display:grid;grid-template-columns:repeat(8,1fr);grid-template-rows:repeat(8,1fr);border-radius:6px;overflow:hidden;position:relative;box-shadow:0 6px 20px rgba(0,0,0,0.6);border:2px solid #2D333B;background:#739552;";
  const rows = Array.from({ length: 8 }, (_, i) => (flipped ? 7 - i : i));
  const cols = Array.from({ length: 8 }, (_, i) => (flipped ? 7 - i : i));
  const lastMv = appState.moves && appState.moves.length ? appState.moves[appState.moves.length - 1] : null;
  let chkNow = false;
  try { chkNow = isKingAttackedStrict(grid, appState.turn); } catch (e) {}

  rows.forEach((r, ri) => cols.forEach((c, ci) => {
    const sq = document.createElement("div");
    const isLight = (r + c) % 2 === 0;
    const ch = grid && grid[r] ? grid[r][c] : null;
    const isKingChk = chkNow && ch && ch.toLowerCase() === "k" && ((ch === "K") === (appState.turn === "w"));
    const isSel = appState.screen === "game" && appState.selected && appState.selected[0] === r && appState.selected[1] === c;
    const targetMv = (dots || []).find(mv => mv[2] === r && mv[3] === c);
    const isLast = lastMv && ((lastMv[0] === r && lastMv[1] === c) || (lastMv[2] === r && lastMv[3] === c));

    let bg = isLight ? "#EBECD0" : "#739552";
    if (appState.boardTheme === "wood") bg = isLight ? "#F0D9B5" : "#B58863";
    if (appState.boardTheme === "dark") bg = isLight ? "#4B5563" : "#262930";
    if (isSel || isLast) bg = isLight ? "#F5F682" : "#B9CA43";
    if (isKingChk) bg = "#E04F4F";

    sq.style.cssText = `background:${bg};display:flex;align-items:center;justify-content:center;position:relative;cursor:pointer;user-select:none;aspect-ratio:1/1;overflow:hidden;`;
    const coordColor = isLight ? (appState.boardTheme === "wood" ? "#B58863" : "#739552") : (appState.boardTheme === "wood" ? "#F0D9B5" : "#EBECD0");

    if (ci === 0) {
      const spR = document.createElement("span");
      spR.textContent = String(8 - r);
      spR.style.cssText = `position:absolute;top:2px;left:3px;font-size:10px;font-weight:800;color:${coordColor};pointer-events:none;line-height:1;z-index:1;`;
      sq.appendChild(spR);
    }
    if (ri === 7) {
      const spF = document.createElement("span");
      spF.textContent = "abcdefgh"[c];
      spF.style.cssText = `position:absolute;bottom:2px;right:3px;font-size:10px;font-weight:800;color:${coordColor};pointer-events:none;line-height:1;z-index:1;`;
      sq.appendChild(spF);
    }
    if (ch) {
      const key = (ch === ch.toUpperCase() ? "w" : "b") + ch.toUpperCase();
      const wrap = document.createElement("div");
      wrap.style.cssText = "width:84%;height:84%;display:flex;align-items:center;justify-content:center;pointer-events:none;z-index:2;";
      if (typeof SVG_PIECES !== "undefined" && SVG_PIECES[key]) {
        wrap.innerHTML = SVG_PIECES[key];
      } else {
        wrap.innerHTML = `<img src="assets/pieces/2d-matte/${key}.png" style="width:100%;height:100%;object-fit:contain">`;
      }
      sq.appendChild(wrap);
    }
    if (targetMv) {
      const dot = document.createElement("div");
      dot.style.cssText = ch
        ? "position:absolute;inset:6%;border-radius:50%;border:4px solid rgba(0,0,0,0.25);pointer-events:none;z-index:3;"
        : "width:30%;height:30%;border-radius:50%;background:rgba(0,0,0,0.22);pointer-events:none;z-index:3;";
      sq.appendChild(dot);
    }
    sq.onclick = () => tapSquare(r, c);
    board.appendChild(sq);
  }));

  let activePack = appState.hintArrow ? { options: [{ mv: appState.hintArrow }], selectedIdx: 0 } : pack;
  if (!activePack && appState.mode === 'trainer' && typeof computeCoachArrows === 'function') { try { const arr = computeCoachArrows(grid, appState.turn, []); if (arr && arr.length) activePack = { options: arr.map(a => ({ mv: [a.fromR, a.fromC, a.toR, a.toC] })), selectedIdx: 0 }; } catch(e){} }
  if (activePack && typeof buildArrowsV2 === "function") {
    try { board.insertAdjacentHTML("beforeend", buildArrowsV2(activePack)); } catch (e) {}
  }
  return board;
};

draw(); });
    const thNames = { classic: "Дошка: Зелена", wood: "Дошка: Дерево", dark: "Дошка: Темна" }, thOrder = ["classic", "wood", "dark"];
    addBtn(sideRow, thNames[appState.boardTheme], false, () => {
      appState.boardTheme = thOrder[(thOrder.indexOf(appState.boardTheme) + 1) % 3];
      localStorage.setItem("v2_btheme", appState.boardTheme); 
window.renderGridV2 = function(grid, dots, pack, flipped) {
  const board = document.createElement("div");
  board.style.cssText = "width:100%;max-width:410px;margin:0 auto;aspect-ratio:1/1;display:grid;grid-template-columns:repeat(8,1fr);grid-template-rows:repeat(8,1fr);border-radius:6px;overflow:hidden;position:relative;box-shadow:0 6px 20px rgba(0,0,0,0.6);border:2px solid #2D333B;background:#739552;";
  const rows = Array.from({ length: 8 }, (_, i) => (flipped ? 7 - i : i));
  const cols = Array.from({ length: 8 }, (_, i) => (flipped ? 7 - i : i));
  const lastMv = appState.moves && appState.moves.length ? appState.moves[appState.moves.length - 1] : null;
  let chkNow = false;
  try { chkNow = isKingAttackedStrict(grid, appState.turn); } catch (e) {}

  rows.forEach((r, ri) => cols.forEach((c, ci) => {
    const sq = document.createElement("div");
    const isLight = (r + c) % 2 === 0;
    const ch = grid && grid[r] ? grid[r][c] : null;
    const isKingChk = chkNow && ch && ch.toLowerCase() === "k" && ((ch === "K") === (appState.turn === "w"));
    const isSel = appState.screen === "game" && appState.selected && appState.selected[0] === r && appState.selected[1] === c;
    const targetMv = (dots || []).find(mv => mv[2] === r && mv[3] === c);
    const isLast = lastMv && ((lastMv[0] === r && lastMv[1] === c) || (lastMv[2] === r && lastMv[3] === c));

    let bg = isLight ? "#EBECD0" : "#739552";
    if (appState.boardTheme === "wood") bg = isLight ? "#F0D9B5" : "#B58863";
    if (appState.boardTheme === "dark") bg = isLight ? "#4B5563" : "#262930";
    if (isSel || isLast) bg = isLight ? "#F5F682" : "#B9CA43";
    if (isKingChk) bg = "#E04F4F";

    sq.style.cssText = `background:${bg};display:flex;align-items:center;justify-content:center;position:relative;cursor:pointer;user-select:none;aspect-ratio:1/1;overflow:hidden;`;
    const coordColor = isLight ? (appState.boardTheme === "wood" ? "#B58863" : "#739552") : (appState.boardTheme === "wood" ? "#F0D9B5" : "#EBECD0");

    if (ci === 0) {
      const spR = document.createElement("span");
      spR.textContent = String(8 - r);
      spR.style.cssText = `position:absolute;top:2px;left:3px;font-size:10px;font-weight:800;color:${coordColor};pointer-events:none;line-height:1;z-index:1;`;
      sq.appendChild(spR);
    }
    if (ri === 7) {
      const spF = document.createElement("span");
      spF.textContent = "abcdefgh"[c];
      spF.style.cssText = `position:absolute;bottom:2px;right:3px;font-size:10px;font-weight:800;color:${coordColor};pointer-events:none;line-height:1;z-index:1;`;
      sq.appendChild(spF);
    }
    if (ch) {
      const key = (ch === ch.toUpperCase() ? "w" : "b") + ch.toUpperCase();
      const wrap = document.createElement("div");
      wrap.style.cssText = "width:84%;height:84%;display:flex;align-items:center;justify-content:center;pointer-events:none;z-index:2;";
      if (typeof SVG_PIECES !== "undefined" && SVG_PIECES[key]) {
        wrap.innerHTML = SVG_PIECES[key];
      } else {
        wrap.innerHTML = `<img src="assets/pieces/2d-matte/${key}.png" style="width:100%;height:100%;object-fit:contain">`;
      }
      sq.appendChild(wrap);
    }
    if (targetMv) {
      const dot = document.createElement("div");
      dot.style.cssText = ch
        ? "position:absolute;inset:6%;border-radius:50%;border:4px solid rgba(0,0,0,0.25);pointer-events:none;z-index:3;"
        : "width:30%;height:30%;border-radius:50%;background:rgba(0,0,0,0.22);pointer-events:none;z-index:3;";
      sq.appendChild(dot);
    }
    sq.onclick = () => tapSquare(r, c);
    board.appendChild(sq);
  }));

  let activePack = appState.hintArrow ? { options: [{ mv: appState.hintArrow }], selectedIdx: 0 } : pack;
  if (!activePack && appState.mode === 'trainer' && typeof computeCoachArrows === 'function') { try { const arr = computeCoachArrows(grid, appState.turn, []); if (arr && arr.length) activePack = { options: arr.map(a => ({ mv: [a.fromR, a.fromC, a.toR, a.toC] })), selectedIdx: 0 }; } catch(e){} }
  if (activePack && typeof buildArrowsV2 === "function") {
    try { board.insertAdjacentHTML("beforeend", buildArrowsV2(activePack)); } catch (e) {}
  }
  return board;
};

draw();
    });
    root.appendChild(sideRow);
    root.appendChild(renderTimePicker(appState, draw));

    addBtn(root, "▶ Грати проти бота", true, () => resetMatch("bot"));
    addBtn(root, "🎯 Тренажер (стрілки + пояснення)", false, () => resetMatch("trainer"));
    addBtn(root, "👥 Гра удвох на одному екрані", false, () => resetMatch("solo"));
    addBtn(root, "← Назад у меню", false, () => { appState.screen = "menu"; 
window.renderGridV2 = function(grid, dots, pack, flipped) {
  const board = document.createElement("div");
  board.style.cssText = "width:100%;max-width:410px;margin:0 auto;aspect-ratio:1/1;display:grid;grid-template-columns:repeat(8,1fr);grid-template-rows:repeat(8,1fr);border-radius:6px;overflow:hidden;position:relative;box-shadow:0 6px 20px rgba(0,0,0,0.6);border:2px solid #2D333B;background:#739552;";
  const rows = Array.from({ length: 8 }, (_, i) => (flipped ? 7 - i : i));
  const cols = Array.from({ length: 8 }, (_, i) => (flipped ? 7 - i : i));
  const lastMv = appState.moves && appState.moves.length ? appState.moves[appState.moves.length - 1] : null;
  let chkNow = false;
  try { chkNow = isKingAttackedStrict(grid, appState.turn); } catch (e) {}

  rows.forEach((r, ri) => cols.forEach((c, ci) => {
    const sq = document.createElement("div");
    const isLight = (r + c) % 2 === 0;
    const ch = grid && grid[r] ? grid[r][c] : null;
    const isKingChk = chkNow && ch && ch.toLowerCase() === "k" && ((ch === "K") === (appState.turn === "w"));
    const isSel = appState.screen === "game" && appState.selected && appState.selected[0] === r && appState.selected[1] === c;
    const targetMv = (dots || []).find(mv => mv[2] === r && mv[3] === c);
    const isLast = lastMv && ((lastMv[0] === r && lastMv[1] === c) || (lastMv[2] === r && lastMv[3] === c));

    let bg = isLight ? "#EBECD0" : "#739552";
    if (appState.boardTheme === "wood") bg = isLight ? "#F0D9B5" : "#B58863";
    if (appState.boardTheme === "dark") bg = isLight ? "#4B5563" : "#262930";
    if (isSel || isLast) bg = isLight ? "#F5F682" : "#B9CA43";
    if (isKingChk) bg = "#E04F4F";

    sq.style.cssText = `background:${bg};display:flex;align-items:center;justify-content:center;position:relative;cursor:pointer;user-select:none;aspect-ratio:1/1;overflow:hidden;`;
    const coordColor = isLight ? (appState.boardTheme === "wood" ? "#B58863" : "#739552") : (appState.boardTheme === "wood" ? "#F0D9B5" : "#EBECD0");

    if (ci === 0) {
      const spR = document.createElement("span");
      spR.textContent = String(8 - r);
      spR.style.cssText = `position:absolute;top:2px;left:3px;font-size:10px;font-weight:800;color:${coordColor};pointer-events:none;line-height:1;z-index:1;`;
      sq.appendChild(spR);
    }
    if (ri === 7) {
      const spF = document.createElement("span");
      spF.textContent = "abcdefgh"[c];
      spF.style.cssText = `position:absolute;bottom:2px;right:3px;font-size:10px;font-weight:800;color:${coordColor};pointer-events:none;line-height:1;z-index:1;`;
      sq.appendChild(spF);
    }
    if (ch) {
      const key = (ch === ch.toUpperCase() ? "w" : "b") + ch.toUpperCase();
      const wrap = document.createElement("div");
      wrap.style.cssText = "width:84%;height:84%;display:flex;align-items:center;justify-content:center;pointer-events:none;z-index:2;";
      if (typeof SVG_PIECES !== "undefined" && SVG_PIECES[key]) {
        wrap.innerHTML = SVG_PIECES[key];
      } else {
        wrap.innerHTML = `<img src="assets/pieces/2d-matte/${key}.png" style="width:100%;height:100%;object-fit:contain">`;
      }
      sq.appendChild(wrap);
    }
    if (targetMv) {
      const dot = document.createElement("div");
      dot.style.cssText = ch
        ? "position:absolute;inset:6%;border-radius:50%;border:4px solid rgba(0,0,0,0.25);pointer-events:none;z-index:3;"
        : "width:30%;height:30%;border-radius:50%;background:rgba(0,0,0,0.22);pointer-events:none;z-index:3;";
      sq.appendChild(dot);
    }
    sq.onclick = () => tapSquare(r, c);
    board.appendChild(sq);
  }));

  let activePack = appState.hintArrow ? { options: [{ mv: appState.hintArrow }], selectedIdx: 0 } : pack;
  if (!activePack && appState.mode === 'trainer' && typeof computeCoachArrows === 'function') { try { const arr = computeCoachArrows(grid, appState.turn, []); if (arr && arr.length) activePack = { options: arr.map(a => ({ mv: [a.fromR, a.fromC, a.toR, a.toC] })), selectedIdx: 0 }; } catch(e){} }
  if (activePack && typeof buildArrowsV2 === "function") {
    try { board.insertAdjacentHTML("beforeend", buildArrowsV2(activePack)); } catch (e) {}
  }
  return board;
};

draw(); });
  } else if (sc === "academy") {
    root.innerHTML = `<h1 class="title">АКАДЕМІЯ ШАХІВ</h1><p class="sub">— ВІД НУЛЯ ДО ПРОФЕСІОНАЛА —</p>`;
    ACADEMY_LESSONS.forEach((les, i) => {
      const card = document.createElement("div"); card.className = "tr-box";
      card.innerHTML = `<div style="font-size:11px;color:#9CA3AF">${les.level}</div><div class="tr-head">${les.title}</div><div class="tr-note">${les.desc}</div>`;
      const go = document.createElement("button"); go.type = "button"; go.className = "tc-pill on";
      go.textContent = "▶ Пройти практичний урок"; go.onclick = () => startLesson(i);
      card.appendChild(go); root.appendChild(card);
    });
    addBtn(root, "← Назад у меню", true, () => { appState.screen = "menu"; 
window.renderGridV2 = function(grid, dots, pack, flipped) {
  const board = document.createElement("div");
  board.style.cssText = "width:100%;max-width:410px;margin:0 auto;aspect-ratio:1/1;display:grid;grid-template-columns:repeat(8,1fr);grid-template-rows:repeat(8,1fr);border-radius:6px;overflow:hidden;position:relative;box-shadow:0 6px 20px rgba(0,0,0,0.6);border:2px solid #2D333B;background:#739552;";
  const rows = Array.from({ length: 8 }, (_, i) => (flipped ? 7 - i : i));
  const cols = Array.from({ length: 8 }, (_, i) => (flipped ? 7 - i : i));
  const lastMv = appState.moves && appState.moves.length ? appState.moves[appState.moves.length - 1] : null;
  let chkNow = false;
  try { chkNow = isKingAttackedStrict(grid, appState.turn); } catch (e) {}

  rows.forEach((r, ri) => cols.forEach((c, ci) => {
    const sq = document.createElement("div");
    const isLight = (r + c) % 2 === 0;
    const ch = grid && grid[r] ? grid[r][c] : null;
    const isKingChk = chkNow && ch && ch.toLowerCase() === "k" && ((ch === "K") === (appState.turn === "w"));
    const isSel = appState.screen === "game" && appState.selected && appState.selected[0] === r && appState.selected[1] === c;
    const targetMv = (dots || []).find(mv => mv[2] === r && mv[3] === c);
    const isLast = lastMv && ((lastMv[0] === r && lastMv[1] === c) || (lastMv[2] === r && lastMv[3] === c));

    let bg = isLight ? "#EBECD0" : "#739552";
    if (appState.boardTheme === "wood") bg = isLight ? "#F0D9B5" : "#B58863";
    if (appState.boardTheme === "dark") bg = isLight ? "#4B5563" : "#262930";
    if (isSel || isLast) bg = isLight ? "#F5F682" : "#B9CA43";
    if (isKingChk) bg = "#E04F4F";

    sq.style.cssText = `background:${bg};display:flex;align-items:center;justify-content:center;position:relative;cursor:pointer;user-select:none;aspect-ratio:1/1;overflow:hidden;`;
    const coordColor = isLight ? (appState.boardTheme === "wood" ? "#B58863" : "#739552") : (appState.boardTheme === "wood" ? "#F0D9B5" : "#EBECD0");

    if (ci === 0) {
      const spR = document.createElement("span");
      spR.textContent = String(8 - r);
      spR.style.cssText = `position:absolute;top:2px;left:3px;font-size:10px;font-weight:800;color:${coordColor};pointer-events:none;line-height:1;z-index:1;`;
      sq.appendChild(spR);
    }
    if (ri === 7) {
      const spF = document.createElement("span");
      spF.textContent = "abcdefgh"[c];
      spF.style.cssText = `position:absolute;bottom:2px;right:3px;font-size:10px;font-weight:800;color:${coordColor};pointer-events:none;line-height:1;z-index:1;`;
      sq.appendChild(spF);
    }
    if (ch) {
      const key = (ch === ch.toUpperCase() ? "w" : "b") + ch.toUpperCase();
      const wrap = document.createElement("div");
      wrap.style.cssText = "width:84%;height:84%;display:flex;align-items:center;justify-content:center;pointer-events:none;z-index:2;";
      if (typeof SVG_PIECES !== "undefined" && SVG_PIECES[key]) {
        wrap.innerHTML = SVG_PIECES[key];
      } else {
        wrap.innerHTML = `<img src="assets/pieces/2d-matte/${key}.png" style="width:100%;height:100%;object-fit:contain">`;
      }
      sq.appendChild(wrap);
    }
    if (targetMv) {
      const dot = document.createElement("div");
      dot.style.cssText = ch
        ? "position:absolute;inset:6%;border-radius:50%;border:4px solid rgba(0,0,0,0.25);pointer-events:none;z-index:3;"
        : "width:30%;height:30%;border-radius:50%;background:rgba(0,0,0,0.22);pointer-events:none;z-index:3;";
      sq.appendChild(dot);
    }
    sq.onclick = () => tapSquare(r, c);
    board.appendChild(sq);
  }));

  let activePack = appState.hintArrow ? { options: [{ mv: appState.hintArrow }], selectedIdx: 0 } : pack;
  if (!activePack && appState.mode === 'trainer' && typeof computeCoachArrows === 'function') { try { const arr = computeCoachArrows(grid, appState.turn, []); if (arr && arr.length) activePack = { options: arr.map(a => ({ mv: [a.fromR, a.fromC, a.toR, a.toC] })), selectedIdx: 0 }; } catch(e){} }
  if (activePack && typeof buildArrowsV2 === "function") {
    try { board.insertAdjacentHTML("beforeend", buildArrowsV2(activePack)); } catch (e) {}
  }
  return board;
};

draw(); });
  } else if (sc === "online") {
    renderOnlineScreenV2(root, appState);
    if (appState.online.code) {
      const shareUrl = window.location.origin + window.location.pathname + "?join=" + appState.online.code;
      addBtn(root, "📋 Скопіювати посилання для друга", true, () => {
        if (navigator.clipboard) navigator.clipboard.writeText(shareUrl);
        alert("Посилання скопійовано! Надішли його другу:\n\n" + shareUrl);
      });
    }
  } else if (sc === "profile") {
    const prof = readV2Profile();
    root.innerHTML = `<h1 class="title">ПРОФІЛЬ</h1><p class="sub">— РЕЙТИНГ ${prof.elo} ELO —</p>`;
    const inp = document.createElement("input"); inp.className = "v2-inp"; inp.placeholder = "Твій нікнейм"; inp.value = prof.name;
    inp.oninput = () => saveV2ProfileName(inp.value); root.appendChild(inp);
    const box = document.createElement("div"); box.className = "tr-box tr-note";
    box.textContent = `Перемог: ${prof.w} · Нічиїх: ${prof.d} · Поразок: ${prof.l} · Уроків пройдено: ${appState.lessonsDone}`;
    root.appendChild(box);
    addBtn(root, "← Назад у меню", true, () => { appState.screen = "menu"; 
window.renderGridV2 = function(grid, dots, pack, flipped) {
  const board = document.createElement("div");
  board.style.cssText = "width:100%;max-width:410px;margin:0 auto;aspect-ratio:1/1;display:grid;grid-template-columns:repeat(8,1fr);grid-template-rows:repeat(8,1fr);border-radius:6px;overflow:hidden;position:relative;box-shadow:0 6px 20px rgba(0,0,0,0.6);border:2px solid #2D333B;background:#739552;";
  const rows = Array.from({ length: 8 }, (_, i) => (flipped ? 7 - i : i));
  const cols = Array.from({ length: 8 }, (_, i) => (flipped ? 7 - i : i));
  const lastMv = appState.moves && appState.moves.length ? appState.moves[appState.moves.length - 1] : null;
  let chkNow = false;
  try { chkNow = isKingAttackedStrict(grid, appState.turn); } catch (e) {}

  rows.forEach((r, ri) => cols.forEach((c, ci) => {
    const sq = document.createElement("div");
    const isLight = (r + c) % 2 === 0;
    const ch = grid && grid[r] ? grid[r][c] : null;
    const isKingChk = chkNow && ch && ch.toLowerCase() === "k" && ((ch === "K") === (appState.turn === "w"));
    const isSel = appState.screen === "game" && appState.selected && appState.selected[0] === r && appState.selected[1] === c;
    const targetMv = (dots || []).find(mv => mv[2] === r && mv[3] === c);
    const isLast = lastMv && ((lastMv[0] === r && lastMv[1] === c) || (lastMv[2] === r && lastMv[3] === c));

    let bg = isLight ? "#EBECD0" : "#739552";
    if (appState.boardTheme === "wood") bg = isLight ? "#F0D9B5" : "#B58863";
    if (appState.boardTheme === "dark") bg = isLight ? "#4B5563" : "#262930";
    if (isSel || isLast) bg = isLight ? "#F5F682" : "#B9CA43";
    if (isKingChk) bg = "#E04F4F";

    sq.style.cssText = `background:${bg};display:flex;align-items:center;justify-content:center;position:relative;cursor:pointer;user-select:none;aspect-ratio:1/1;overflow:hidden;`;
    const coordColor = isLight ? (appState.boardTheme === "wood" ? "#B58863" : "#739552") : (appState.boardTheme === "wood" ? "#F0D9B5" : "#EBECD0");

    if (ci === 0) {
      const spR = document.createElement("span");
      spR.textContent = String(8 - r);
      spR.style.cssText = `position:absolute;top:2px;left:3px;font-size:10px;font-weight:800;color:${coordColor};pointer-events:none;line-height:1;z-index:1;`;
      sq.appendChild(spR);
    }
    if (ri === 7) {
      const spF = document.createElement("span");
      spF.textContent = "abcdefgh"[c];
      spF.style.cssText = `position:absolute;bottom:2px;right:3px;font-size:10px;font-weight:800;color:${coordColor};pointer-events:none;line-height:1;z-index:1;`;
      sq.appendChild(spF);
    }
    if (ch) {
      const key = (ch === ch.toUpperCase() ? "w" : "b") + ch.toUpperCase();
      const wrap = document.createElement("div");
      wrap.style.cssText = "width:84%;height:84%;display:flex;align-items:center;justify-content:center;pointer-events:none;z-index:2;";
      if (typeof SVG_PIECES !== "undefined" && SVG_PIECES[key]) {
        wrap.innerHTML = SVG_PIECES[key];
      } else {
        wrap.innerHTML = `<img src="assets/pieces/2d-matte/${key}.png" style="width:100%;height:100%;object-fit:contain">`;
      }
      sq.appendChild(wrap);
    }
    if (targetMv) {
      const dot = document.createElement("div");
      dot.style.cssText = ch
        ? "position:absolute;inset:6%;border-radius:50%;border:4px solid rgba(0,0,0,0.25);pointer-events:none;z-index:3;"
        : "width:30%;height:30%;border-radius:50%;background:rgba(0,0,0,0.22);pointer-events:none;z-index:3;";
      sq.appendChild(dot);
    }
    sq.onclick = () => tapSquare(r, c);
    board.appendChild(sq);
  }));

  let activePack = appState.hintArrow ? { options: [{ mv: appState.hintArrow }], selectedIdx: 0 } : pack;
  if (!activePack && appState.mode === 'trainer' && typeof computeCoachArrows === 'function') { try { const arr = computeCoachArrows(grid, appState.turn, []); if (arr && arr.length) activePack = { options: arr.map(a => ({ mv: [a.fromR, a.fromC, a.toR, a.toC] })), selectedIdx: 0 }; } catch(e){} }
  if (activePack && typeof buildArrowsV2 === "function") {
    try { board.insertAdjacentHTML("beforeend", buildArrowsV2(activePack)); } catch (e) {}
  }
  return board;
};

draw(); });
  } else if (sc === "theory") {
    root.innerHTML = `<h1 class="title">БАЗА ДЕБЮТІВ</h1><p class="sub">— НАТИСНИ, ЩОБ ВІДПРАЦЮВАТИ —</p>`;
    OPENING_BOOK_LINES.forEach(op => {
      const card = document.createElement("div"); card.className = "tr-box";
      card.innerHTML = `<div class="tr-head">${op.name}</div><div class="tr-note">${op.idea}<br><span style="color:#9CA3AF">${op.goals}</span></div>`;
      const goBtn = document.createElement("button"); goBtn.type = "button"; goBtn.className = "tc-pill on";
      goBtn.textContent = "▶ Тренувати цей дебют";
      goBtn.onclick = () => {
        appState.customSeq = [...op.seq];
        appState.playerSide = "w";
        resetMatch("trainer");
      };
      card.appendChild(goBtn); root.appendChild(card);
    });
    addBtn(root, "← Назад у меню", true, () => { appState.screen = "menu"; 
window.renderGridV2 = function(grid, dots, pack, flipped) {
  const board = document.createElement("div");
  board.style.cssText = "width:100%;max-width:410px;margin:0 auto;aspect-ratio:1/1;display:grid;grid-template-columns:repeat(8,1fr);grid-template-rows:repeat(8,1fr);border-radius:6px;overflow:hidden;position:relative;box-shadow:0 6px 20px rgba(0,0,0,0.6);border:2px solid #2D333B;background:#739552;";
  const rows = Array.from({ length: 8 }, (_, i) => (flipped ? 7 - i : i));
  const cols = Array.from({ length: 8 }, (_, i) => (flipped ? 7 - i : i));
  const lastMv = appState.moves && appState.moves.length ? appState.moves[appState.moves.length - 1] : null;
  let chkNow = false;
  try { chkNow = isKingAttackedStrict(grid, appState.turn); } catch (e) {}

  rows.forEach((r, ri) => cols.forEach((c, ci) => {
    const sq = document.createElement("div");
    const isLight = (r + c) % 2 === 0;
    const ch = grid && grid[r] ? grid[r][c] : null;
    const isKingChk = chkNow && ch && ch.toLowerCase() === "k" && ((ch === "K") === (appState.turn === "w"));
    const isSel = appState.screen === "game" && appState.selected && appState.selected[0] === r && appState.selected[1] === c;
    const targetMv = (dots || []).find(mv => mv[2] === r && mv[3] === c);
    const isLast = lastMv && ((lastMv[0] === r && lastMv[1] === c) || (lastMv[2] === r && lastMv[3] === c));

    let bg = isLight ? "#EBECD0" : "#739552";
    if (appState.boardTheme === "wood") bg = isLight ? "#F0D9B5" : "#B58863";
    if (appState.boardTheme === "dark") bg = isLight ? "#4B5563" : "#262930";
    if (isSel || isLast) bg = isLight ? "#F5F682" : "#B9CA43";
    if (isKingChk) bg = "#E04F4F";

    sq.style.cssText = `background:${bg};display:flex;align-items:center;justify-content:center;position:relative;cursor:pointer;user-select:none;aspect-ratio:1/1;overflow:hidden;`;
    const coordColor = isLight ? (appState.boardTheme === "wood" ? "#B58863" : "#739552") : (appState.boardTheme === "wood" ? "#F0D9B5" : "#EBECD0");

    if (ci === 0) {
      const spR = document.createElement("span");
      spR.textContent = String(8 - r);
      spR.style.cssText = `position:absolute;top:2px;left:3px;font-size:10px;font-weight:800;color:${coordColor};pointer-events:none;line-height:1;z-index:1;`;
      sq.appendChild(spR);
    }
    if (ri === 7) {
      const spF = document.createElement("span");
      spF.textContent = "abcdefgh"[c];
      spF.style.cssText = `position:absolute;bottom:2px;right:3px;font-size:10px;font-weight:800;color:${coordColor};pointer-events:none;line-height:1;z-index:1;`;
      sq.appendChild(spF);
    }
    if (ch) {
      const key = (ch === ch.toUpperCase() ? "w" : "b") + ch.toUpperCase();
      const wrap = document.createElement("div");
      wrap.style.cssText = "width:84%;height:84%;display:flex;align-items:center;justify-content:center;pointer-events:none;z-index:2;";
      if (typeof SVG_PIECES !== "undefined" && SVG_PIECES[key]) {
        wrap.innerHTML = SVG_PIECES[key];
      } else {
        wrap.innerHTML = `<img src="assets/pieces/2d-matte/${key}.png" style="width:100%;height:100%;object-fit:contain">`;
      }
      sq.appendChild(wrap);
    }
    if (targetMv) {
      const dot = document.createElement("div");
      dot.style.cssText = ch
        ? "position:absolute;inset:6%;border-radius:50%;border:4px solid rgba(0,0,0,0.25);pointer-events:none;z-index:3;"
        : "width:30%;height:30%;border-radius:50%;background:rgba(0,0,0,0.22);pointer-events:none;z-index:3;";
      sq.appendChild(dot);
    }
    sq.onclick = () => tapSquare(r, c);
    board.appendChild(sq);
  }));

  let activePack = appState.hintArrow ? { options: [{ mv: appState.hintArrow }], selectedIdx: 0 } : pack;
  if (!activePack && appState.mode === 'trainer' && typeof computeCoachArrows === 'function') { try { const arr = computeCoachArrows(grid, appState.turn, []); if (arr && arr.length) activePack = { options: arr.map(a => ({ mv: [a.fromR, a.fromC, a.toR, a.toC] })), selectedIdx: 0 }; } catch(e){} }
  if (activePack && typeof buildArrowsV2 === "function") {
    try { board.insertAdjacentHTML("beforeend", buildArrowsV2(activePack)); } catch (e) {}
  }
  return board;
};

draw(); });
  }
  else {
    const isOn = appState.mode === "online", isLes = appState.mode === "lesson";
    const mySide = isOn ? appState.online.mySide : appState.playerSide;

    if (!isLes) {
      const mat = document.createElement("div"); mat.className = "mat-bar";
      mat.textContent = calcMaterialInfo(appState.grid, mySide); root.appendChild(mat);
    }
    if (appState.timeId !== "off" && !isLes) {
      const bar = document.createElement("div"); bar.className = "clocks";
      bar.innerHTML = `<div class="clk ${appState.turn === "b" ? "turn" : ""}"><span>Чорні</span><span id="clk-b">${fmtTime(appState.clockB)}</span></div><div class="clk ${appState.turn === "w" ? "turn" : ""}"><span>Білі</span><span id="clk-w">${fmtTime(appState.clockW)}</span></div>`;
      root.appendChild(bar);
    }

    const st = document.createElement("div"); st.className = "status"; st.textContent = appState.status; root.appendChild(st);

    let leg = []; try { leg = validMoves(appState.grid, appState.turn, appState); } catch(e) { st.textContent = 'Помилка правил: ' + e.message; }
    const dots = appState.selected ? leg.filter(m => m[0] === appState.selected[0] && m[1] === appState.selected[1]) : [];
    const lesObj = isLes ? ACADEMY_LESSONS[appState.lessonIdx] : null;
    const hintPack = (isLes && appState.lessonHint) ? { options: [{ mv: [lesObj.fromR, lesObj.fromC, lesObj.toR, lesObj.toC] }], selectedIdx: 0 } : null;

    try { root.appendChild(renderGridV2(appState.grid, dots, isLes ? hintPack : (appState.mode === "trainer" ? appState.pack : null), isOn ? appState.online.mySide === "b" : appState.flipped)); } catch(err) { const eb = document.createElement("div"); eb.style.cssText="background:#7f1d1d;color:#fff;padding:10px;border-radius:8px;font-size:12px"; eb.textContent="Помилка дошки: " + err.message; root.appendChild(eb); }

    if (appState.mode === "trainer") root.appendChild(renderTrainerPanelV2(appState, draw));

    if (isLes) {
      const lRow = document.createElement("div"); lRow.className = "row-2";
      addBtn(lRow, "💡 Показати стрілку", false, () => { appState.lessonHint = true; 
window.renderGridV2 = function(grid, dots, pack, flipped) {
  const board = document.createElement("div");
  board.style.cssText = "width:100%;max-width:410px;margin:0 auto;aspect-ratio:1/1;display:grid;grid-template-columns:repeat(8,1fr);grid-template-rows:repeat(8,1fr);border-radius:6px;overflow:hidden;position:relative;box-shadow:0 6px 20px rgba(0,0,0,0.6);border:2px solid #2D333B;background:#739552;";
  const rows = Array.from({ length: 8 }, (_, i) => (flipped ? 7 - i : i));
  const cols = Array.from({ length: 8 }, (_, i) => (flipped ? 7 - i : i));
  const lastMv = appState.moves && appState.moves.length ? appState.moves[appState.moves.length - 1] : null;
  let chkNow = false;
  try { chkNow = isKingAttackedStrict(grid, appState.turn); } catch (e) {}

  rows.forEach((r, ri) => cols.forEach((c, ci) => {
    const sq = document.createElement("div");
    const isLight = (r + c) % 2 === 0;
    const ch = grid && grid[r] ? grid[r][c] : null;
    const isKingChk = chkNow && ch && ch.toLowerCase() === "k" && ((ch === "K") === (appState.turn === "w"));
    const isSel = appState.screen === "game" && appState.selected && appState.selected[0] === r && appState.selected[1] === c;
    const targetMv = (dots || []).find(mv => mv[2] === r && mv[3] === c);
    const isLast = lastMv && ((lastMv[0] === r && lastMv[1] === c) || (lastMv[2] === r && lastMv[3] === c));

    let bg = isLight ? "#EBECD0" : "#739552";
    if (appState.boardTheme === "wood") bg = isLight ? "#F0D9B5" : "#B58863";
    if (appState.boardTheme === "dark") bg = isLight ? "#4B5563" : "#262930";
    if (isSel || isLast) bg = isLight ? "#F5F682" : "#B9CA43";
    if (isKingChk) bg = "#E04F4F";

    sq.style.cssText = `background:${bg};display:flex;align-items:center;justify-content:center;position:relative;cursor:pointer;user-select:none;aspect-ratio:1/1;overflow:hidden;`;
    const coordColor = isLight ? (appState.boardTheme === "wood" ? "#B58863" : "#739552") : (appState.boardTheme === "wood" ? "#F0D9B5" : "#EBECD0");

    if (ci === 0) {
      const spR = document.createElement("span");
      spR.textContent = String(8 - r);
      spR.style.cssText = `position:absolute;top:2px;left:3px;font-size:10px;font-weight:800;color:${coordColor};pointer-events:none;line-height:1;z-index:1;`;
      sq.appendChild(spR);
    }
    if (ri === 7) {
      const spF = document.createElement("span");
      spF.textContent = "abcdefgh"[c];
      spF.style.cssText = `position:absolute;bottom:2px;right:3px;font-size:10px;font-weight:800;color:${coordColor};pointer-events:none;line-height:1;z-index:1;`;
      sq.appendChild(spF);
    }
    if (ch) {
      const key = (ch === ch.toUpperCase() ? "w" : "b") + ch.toUpperCase();
      const wrap = document.createElement("div");
      wrap.style.cssText = "width:84%;height:84%;display:flex;align-items:center;justify-content:center;pointer-events:none;z-index:2;";
      if (typeof SVG_PIECES !== "undefined" && SVG_PIECES[key]) {
        wrap.innerHTML = SVG_PIECES[key];
      } else {
        wrap.innerHTML = `<img src="assets/pieces/2d-matte/${key}.png" style="width:100%;height:100%;object-fit:contain">`;
      }
      sq.appendChild(wrap);
    }
    if (targetMv) {
      const dot = document.createElement("div");
      dot.style.cssText = ch
        ? "position:absolute;inset:6%;border-radius:50%;border:4px solid rgba(0,0,0,0.25);pointer-events:none;z-index:3;"
        : "width:30%;height:30%;border-radius:50%;background:rgba(0,0,0,0.22);pointer-events:none;z-index:3;";
      sq.appendChild(dot);
    }
    sq.onclick = () => tapSquare(r, c);
    board.appendChild(sq);
  }));

  let activePack = appState.hintArrow ? { options: [{ mv: appState.hintArrow }], selectedIdx: 0 } : pack;
  if (!activePack && appState.mode === 'trainer' && typeof computeCoachArrows === 'function') { try { const arr = computeCoachArrows(grid, appState.turn, []); if (arr && arr.length) activePack = { options: arr.map(a => ({ mv: [a.fromR, a.fromC, a.toR, a.toC] })), selectedIdx: 0 }; } catch(e){} }
  if (activePack && typeof buildArrowsV2 === "function") {
    try { board.insertAdjacentHTML("beforeend", buildArrowsV2(activePack)); } catch (e) {}
  }
  return board;
};

draw(); });
      addBtn(lRow, "Наступний урок ›", true, () => startLesson(appState.lessonIdx + 1));
      root.appendChild(lRow);
      addBtn(root, "← До списку уроків", false, () => { appState.screen = "academy"; 
window.renderGridV2 = function(grid, dots, pack, flipped) {
  const board = document.createElement("div");
  board.style.cssText = "width:100%;max-width:410px;margin:0 auto;aspect-ratio:1/1;display:grid;grid-template-columns:repeat(8,1fr);grid-template-rows:repeat(8,1fr);border-radius:6px;overflow:hidden;position:relative;box-shadow:0 6px 20px rgba(0,0,0,0.6);border:2px solid #2D333B;background:#739552;";
  const rows = Array.from({ length: 8 }, (_, i) => (flipped ? 7 - i : i));
  const cols = Array.from({ length: 8 }, (_, i) => (flipped ? 7 - i : i));
  const lastMv = appState.moves && appState.moves.length ? appState.moves[appState.moves.length - 1] : null;
  let chkNow = false;
  try { chkNow = isKingAttackedStrict(grid, appState.turn); } catch (e) {}

  rows.forEach((r, ri) => cols.forEach((c, ci) => {
    const sq = document.createElement("div");
    const isLight = (r + c) % 2 === 0;
    const ch = grid && grid[r] ? grid[r][c] : null;
    const isKingChk = chkNow && ch && ch.toLowerCase() === "k" && ((ch === "K") === (appState.turn === "w"));
    const isSel = appState.screen === "game" && appState.selected && appState.selected[0] === r && appState.selected[1] === c;
    const targetMv = (dots || []).find(mv => mv[2] === r && mv[3] === c);
    const isLast = lastMv && ((lastMv[0] === r && lastMv[1] === c) || (lastMv[2] === r && lastMv[3] === c));

    let bg = isLight ? "#EBECD0" : "#739552";
    if (appState.boardTheme === "wood") bg = isLight ? "#F0D9B5" : "#B58863";
    if (appState.boardTheme === "dark") bg = isLight ? "#4B5563" : "#262930";
    if (isSel || isLast) bg = isLight ? "#F5F682" : "#B9CA43";
    if (isKingChk) bg = "#E04F4F";

    sq.style.cssText = `background:${bg};display:flex;align-items:center;justify-content:center;position:relative;cursor:pointer;user-select:none;aspect-ratio:1/1;overflow:hidden;`;
    const coordColor = isLight ? (appState.boardTheme === "wood" ? "#B58863" : "#739552") : (appState.boardTheme === "wood" ? "#F0D9B5" : "#EBECD0");

    if (ci === 0) {
      const spR = document.createElement("span");
      spR.textContent = String(8 - r);
      spR.style.cssText = `position:absolute;top:2px;left:3px;font-size:10px;font-weight:800;color:${coordColor};pointer-events:none;line-height:1;z-index:1;`;
      sq.appendChild(spR);
    }
    if (ri === 7) {
      const spF = document.createElement("span");
      spF.textContent = "abcdefgh"[c];
      spF.style.cssText = `position:absolute;bottom:2px;right:3px;font-size:10px;font-weight:800;color:${coordColor};pointer-events:none;line-height:1;z-index:1;`;
      sq.appendChild(spF);
    }
    if (ch) {
      const key = (ch === ch.toUpperCase() ? "w" : "b") + ch.toUpperCase();
      const wrap = document.createElement("div");
      wrap.style.cssText = "width:84%;height:84%;display:flex;align-items:center;justify-content:center;pointer-events:none;z-index:2;";
      if (typeof SVG_PIECES !== "undefined" && SVG_PIECES[key]) {
        wrap.innerHTML = SVG_PIECES[key];
      } else {
        wrap.innerHTML = `<img src="assets/pieces/2d-matte/${key}.png" style="width:100%;height:100%;object-fit:contain">`;
      }
      sq.appendChild(wrap);
    }
    if (targetMv) {
      const dot = document.createElement("div");
      dot.style.cssText = ch
        ? "position:absolute;inset:6%;border-radius:50%;border:4px solid rgba(0,0,0,0.25);pointer-events:none;z-index:3;"
        : "width:30%;height:30%;border-radius:50%;background:rgba(0,0,0,0.22);pointer-events:none;z-index:3;";
      sq.appendChild(dot);
    }
    sq.onclick = () => tapSquare(r, c);
    board.appendChild(sq);
  }));

  let activePack = appState.hintArrow ? { options: [{ mv: appState.hintArrow }], selectedIdx: 0 } : pack;
  if (!activePack && appState.mode === 'trainer' && typeof computeCoachArrows === 'function') { try { const arr = computeCoachArrows(grid, appState.turn, []); if (arr && arr.length) activePack = { options: arr.map(a => ({ mv: [a.fromR, a.fromC, a.toR, a.toC] })), selectedIdx: 0 }; } catch(e){} }
  if (activePack && typeof buildArrowsV2 === "function") {
    try { board.insertAdjacentHTML("beforeend", buildArrowsV2(activePack)); } catch (e) {}
  }
  return board;
};

draw(); });
    } else if (!isOn) {
      const t4 = document.createElement("div"); t4.className = "tools-4";
      addBtn(t4, "↩ Назад", false, () => undoLastMoveV2(appState, draw));
      addBtn(t4, "⇅ Повернути", false, () => { appState.flipped = !appState.flipped; 
window.renderGridV2 = function(grid, dots, pack, flipped) {
  const board = document.createElement("div");
  board.style.cssText = "width:100%;max-width:410px;margin:0 auto;aspect-ratio:1/1;display:grid;grid-template-columns:repeat(8,1fr);grid-template-rows:repeat(8,1fr);border-radius:6px;overflow:hidden;position:relative;box-shadow:0 6px 20px rgba(0,0,0,0.6);border:2px solid #2D333B;background:#739552;";
  const rows = Array.from({ length: 8 }, (_, i) => (flipped ? 7 - i : i));
  const cols = Array.from({ length: 8 }, (_, i) => (flipped ? 7 - i : i));
  const lastMv = appState.moves && appState.moves.length ? appState.moves[appState.moves.length - 1] : null;
  let chkNow = false;
  try { chkNow = isKingAttackedStrict(grid, appState.turn); } catch (e) {}

  rows.forEach((r, ri) => cols.forEach((c, ci) => {
    const sq = document.createElement("div");
    const isLight = (r + c) % 2 === 0;
    const ch = grid && grid[r] ? grid[r][c] : null;
    const isKingChk = chkNow && ch && ch.toLowerCase() === "k" && ((ch === "K") === (appState.turn === "w"));
    const isSel = appState.screen === "game" && appState.selected && appState.selected[0] === r && appState.selected[1] === c;
    const targetMv = (dots || []).find(mv => mv[2] === r && mv[3] === c);
    const isLast = lastMv && ((lastMv[0] === r && lastMv[1] === c) || (lastMv[2] === r && lastMv[3] === c));

    let bg = isLight ? "#EBECD0" : "#739552";
    if (appState.boardTheme === "wood") bg = isLight ? "#F0D9B5" : "#B58863";
    if (appState.boardTheme === "dark") bg = isLight ? "#4B5563" : "#262930";
    if (isSel || isLast) bg = isLight ? "#F5F682" : "#B9CA43";
    if (isKingChk) bg = "#E04F4F";

    sq.style.cssText = `background:${bg};display:flex;align-items:center;justify-content:center;position:relative;cursor:pointer;user-select:none;aspect-ratio:1/1;overflow:hidden;`;
    const coordColor = isLight ? (appState.boardTheme === "wood" ? "#B58863" : "#739552") : (appState.boardTheme === "wood" ? "#F0D9B5" : "#EBECD0");

    if (ci === 0) {
      const spR = document.createElement("span");
      spR.textContent = String(8 - r);
      spR.style.cssText = `position:absolute;top:2px;left:3px;font-size:10px;font-weight:800;color:${coordColor};pointer-events:none;line-height:1;z-index:1;`;
      sq.appendChild(spR);
    }
    if (ri === 7) {
      const spF = document.createElement("span");
      spF.textContent = "abcdefgh"[c];
      spF.style.cssText = `position:absolute;bottom:2px;right:3px;font-size:10px;font-weight:800;color:${coordColor};pointer-events:none;line-height:1;z-index:1;`;
      sq.appendChild(spF);
    }
    if (ch) {
      const key = (ch === ch.toUpperCase() ? "w" : "b") + ch.toUpperCase();
      const wrap = document.createElement("div");
      wrap.style.cssText = "width:84%;height:84%;display:flex;align-items:center;justify-content:center;pointer-events:none;z-index:2;";
      if (typeof SVG_PIECES !== "undefined" && SVG_PIECES[key]) {
        wrap.innerHTML = SVG_PIECES[key];
      } else {
        wrap.innerHTML = `<img src="assets/pieces/2d-matte/${key}.png" style="width:100%;height:100%;object-fit:contain">`;
      }
      sq.appendChild(wrap);
    }
    if (targetMv) {
      const dot = document.createElement("div");
      dot.style.cssText = ch
        ? "position:absolute;inset:6%;border-radius:50%;border:4px solid rgba(0,0,0,0.25);pointer-events:none;z-index:3;"
        : "width:30%;height:30%;border-radius:50%;background:rgba(0,0,0,0.22);pointer-events:none;z-index:3;";
      sq.appendChild(dot);
    }
    sq.onclick = () => tapSquare(r, c);
    board.appendChild(sq);
  }));

  let activePack = appState.hintArrow ? { options: [{ mv: appState.hintArrow }], selectedIdx: 0 } : pack;
  if (!activePack && appState.mode === 'trainer' && typeof computeCoachArrows === 'function') { try { const arr = computeCoachArrows(grid, appState.turn, []); if (arr && arr.length) activePack = { options: arr.map(a => ({ mv: [a.fromR, a.fromC, a.toR, a.toC] })), selectedIdx: 0 }; } catch(e){} }
  if (activePack && typeof buildArrowsV2 === "function") {
    try { board.insertAdjacentHTML("beforeend", buildArrowsV2(activePack)); } catch (e) {}
  }
  return board;
};

draw(); });
      addBtn(t4, "💡 Підказка", false, () => {
        const best = searchBestMoveTimed(appState.grid, appState, appState.turn, 3, 220).move;
        if (best) { appState.hintArrow = best; 
window.renderGridV2 = function(grid, dots, pack, flipped) {
  const board = document.createElement("div");
  board.style.cssText = "width:100%;max-width:410px;margin:0 auto;aspect-ratio:1/1;display:grid;grid-template-columns:repeat(8,1fr);grid-template-rows:repeat(8,1fr);border-radius:6px;overflow:hidden;position:relative;box-shadow:0 6px 20px rgba(0,0,0,0.6);border:2px solid #2D333B;background:#739552;";
  const rows = Array.from({ length: 8 }, (_, i) => (flipped ? 7 - i : i));
  const cols = Array.from({ length: 8 }, (_, i) => (flipped ? 7 - i : i));
  const lastMv = appState.moves && appState.moves.length ? appState.moves[appState.moves.length - 1] : null;
  let chkNow = false;
  try { chkNow = isKingAttackedStrict(grid, appState.turn); } catch (e) {}

  rows.forEach((r, ri) => cols.forEach((c, ci) => {
    const sq = document.createElement("div");
    const isLight = (r + c) % 2 === 0;
    const ch = grid && grid[r] ? grid[r][c] : null;
    const isKingChk = chkNow && ch && ch.toLowerCase() === "k" && ((ch === "K") === (appState.turn === "w"));
    const isSel = appState.screen === "game" && appState.selected && appState.selected[0] === r && appState.selected[1] === c;
    const targetMv = (dots || []).find(mv => mv[2] === r && mv[3] === c);
    const isLast = lastMv && ((lastMv[0] === r && lastMv[1] === c) || (lastMv[2] === r && lastMv[3] === c));

    let bg = isLight ? "#EBECD0" : "#739552";
    if (appState.boardTheme === "wood") bg = isLight ? "#F0D9B5" : "#B58863";
    if (appState.boardTheme === "dark") bg = isLight ? "#4B5563" : "#262930";
    if (isSel || isLast) bg = isLight ? "#F5F682" : "#B9CA43";
    if (isKingChk) bg = "#E04F4F";

    sq.style.cssText = `background:${bg};display:flex;align-items:center;justify-content:center;position:relative;cursor:pointer;user-select:none;aspect-ratio:1/1;overflow:hidden;`;
    const coordColor = isLight ? (appState.boardTheme === "wood" ? "#B58863" : "#739552") : (appState.boardTheme === "wood" ? "#F0D9B5" : "#EBECD0");

    if (ci === 0) {
      const spR = document.createElement("span");
      spR.textContent = String(8 - r);
      spR.style.cssText = `position:absolute;top:2px;left:3px;font-size:10px;font-weight:800;color:${coordColor};pointer-events:none;line-height:1;z-index:1;`;
      sq.appendChild(spR);
    }
    if (ri === 7) {
      const spF = document.createElement("span");
      spF.textContent = "abcdefgh"[c];
      spF.style.cssText = `position:absolute;bottom:2px;right:3px;font-size:10px;font-weight:800;color:${coordColor};pointer-events:none;line-height:1;z-index:1;`;
      sq.appendChild(spF);
    }
    if (ch) {
      const key = (ch === ch.toUpperCase() ? "w" : "b") + ch.toUpperCase();
      const wrap = document.createElement("div");
      wrap.style.cssText = "width:84%;height:84%;display:flex;align-items:center;justify-content:center;pointer-events:none;z-index:2;";
      if (typeof SVG_PIECES !== "undefined" && SVG_PIECES[key]) {
        wrap.innerHTML = SVG_PIECES[key];
      } else {
        wrap.innerHTML = `<img src="assets/pieces/2d-matte/${key}.png" style="width:100%;height:100%;object-fit:contain">`;
      }
      sq.appendChild(wrap);
    }
    if (targetMv) {
      const dot = document.createElement("div");
      dot.style.cssText = ch
        ? "position:absolute;inset:6%;border-radius:50%;border:4px solid rgba(0,0,0,0.25);pointer-events:none;z-index:3;"
        : "width:30%;height:30%;border-radius:50%;background:rgba(0,0,0,0.22);pointer-events:none;z-index:3;";
      sq.appendChild(dot);
    }
    sq.onclick = () => tapSquare(r, c);
    board.appendChild(sq);
  }));

  let activePack = appState.hintArrow ? { options: [{ mv: appState.hintArrow }], selectedIdx: 0 } : pack;
  if (!activePack && appState.mode === 'trainer' && typeof computeCoachArrows === 'function') { try { const arr = computeCoachArrows(grid, appState.turn, []); if (arr && arr.length) activePack = { options: arr.map(a => ({ mv: [a.fromR, a.fromC, a.toR, a.toC] })), selectedIdx: 0 }; } catch(e){} }
  if (activePack && typeof buildArrowsV2 === "function") {
    try { board.insertAdjacentHTML("beforeend", buildArrowsV2(activePack)); } catch (e) {}
  }
  return board;
};

draw(); }
      });
      addBtn(t4, "↻ Заново", false, () => resetMatch(appState.mode));
      root.appendChild(t4);
      addBtn(root, "← Головне меню", false, () => { appState.screen = "menu"; 
window.renderGridV2 = function(grid, dots, pack, flipped) {
  const board = document.createElement("div");
  board.style.cssText = "width:100%;max-width:410px;margin:0 auto;aspect-ratio:1/1;display:grid;grid-template-columns:repeat(8,1fr);grid-template-rows:repeat(8,1fr);border-radius:6px;overflow:hidden;position:relative;box-shadow:0 6px 20px rgba(0,0,0,0.6);border:2px solid #2D333B;background:#739552;";
  const rows = Array.from({ length: 8 }, (_, i) => (flipped ? 7 - i : i));
  const cols = Array.from({ length: 8 }, (_, i) => (flipped ? 7 - i : i));
  const lastMv = appState.moves && appState.moves.length ? appState.moves[appState.moves.length - 1] : null;
  let chkNow = false;
  try { chkNow = isKingAttackedStrict(grid, appState.turn); } catch (e) {}

  rows.forEach((r, ri) => cols.forEach((c, ci) => {
    const sq = document.createElement("div");
    const isLight = (r + c) % 2 === 0;
    const ch = grid && grid[r] ? grid[r][c] : null;
    const isKingChk = chkNow && ch && ch.toLowerCase() === "k" && ((ch === "K") === (appState.turn === "w"));
    const isSel = appState.screen === "game" && appState.selected && appState.selected[0] === r && appState.selected[1] === c;
    const targetMv = (dots || []).find(mv => mv[2] === r && mv[3] === c);
    const isLast = lastMv && ((lastMv[0] === r && lastMv[1] === c) || (lastMv[2] === r && lastMv[3] === c));

    let bg = isLight ? "#EBECD0" : "#739552";
    if (appState.boardTheme === "wood") bg = isLight ? "#F0D9B5" : "#B58863";
    if (appState.boardTheme === "dark") bg = isLight ? "#4B5563" : "#262930";
    if (isSel || isLast) bg = isLight ? "#F5F682" : "#B9CA43";
    if (isKingChk) bg = "#E04F4F";

    sq.style.cssText = `background:${bg};display:flex;align-items:center;justify-content:center;position:relative;cursor:pointer;user-select:none;aspect-ratio:1/1;overflow:hidden;`;
    const coordColor = isLight ? (appState.boardTheme === "wood" ? "#B58863" : "#739552") : (appState.boardTheme === "wood" ? "#F0D9B5" : "#EBECD0");

    if (ci === 0) {
      const spR = document.createElement("span");
      spR.textContent = String(8 - r);
      spR.style.cssText = `position:absolute;top:2px;left:3px;font-size:10px;font-weight:800;color:${coordColor};pointer-events:none;line-height:1;z-index:1;`;
      sq.appendChild(spR);
    }
    if (ri === 7) {
      const spF = document.createElement("span");
      spF.textContent = "abcdefgh"[c];
      spF.style.cssText = `position:absolute;bottom:2px;right:3px;font-size:10px;font-weight:800;color:${coordColor};pointer-events:none;line-height:1;z-index:1;`;
      sq.appendChild(spF);
    }
    if (ch) {
      const key = (ch === ch.toUpperCase() ? "w" : "b") + ch.toUpperCase();
      const wrap = document.createElement("div");
      wrap.style.cssText = "width:84%;height:84%;display:flex;align-items:center;justify-content:center;pointer-events:none;z-index:2;";
      if (typeof SVG_PIECES !== "undefined" && SVG_PIECES[key]) {
        wrap.innerHTML = SVG_PIECES[key];
      } else {
        wrap.innerHTML = `<img src="assets/pieces/2d-matte/${key}.png" style="width:100%;height:100%;object-fit:contain">`;
      }
      sq.appendChild(wrap);
    }
    if (targetMv) {
      const dot = document.createElement("div");
      dot.style.cssText = ch
        ? "position:absolute;inset:6%;border-radius:50%;border:4px solid rgba(0,0,0,0.25);pointer-events:none;z-index:3;"
        : "width:30%;height:30%;border-radius:50%;background:rgba(0,0,0,0.22);pointer-events:none;z-index:3;";
      sq.appendChild(dot);
    }
    sq.onclick = () => tapSquare(r, c);
    board.appendChild(sq);
  }));

  let activePack = appState.hintArrow ? { options: [{ mv: appState.hintArrow }], selectedIdx: 0 } : pack;
  if (!activePack && appState.mode === 'trainer' && typeof computeCoachArrows === 'function') { try { const arr = computeCoachArrows(grid, appState.turn, []); if (arr && arr.length) activePack = { options: arr.map(a => ({ mv: [a.fromR, a.fromC, a.toR, a.toC] })), selectedIdx: 0 }; } catch(e){} }
  if (activePack && typeof buildArrowsV2 === "function") {
    try { board.insertAdjacentHTML("beforeend", buildArrowsV2(activePack)); } catch (e) {}
  }
  return board;
};

draw(); });
    } else {
      const oRow = document.createElement("div"); oRow.className = "row-2";
      addBtn(oRow, "Нічия", false, () => { if (!appState.over) sendOnlineV2(appState, { type: "draw_offer" }); });
      addBtn(oRow, "Здатися", false, () => { if (!appState.over) { sendOnlineV2(appState, { type: "resign" }); finishV2Match(appState, 0, "Здача партії"); 
window.renderGridV2 = function(grid, dots, pack, flipped) {
  const board = document.createElement("div");
  board.style.cssText = "width:100%;max-width:410px;margin:0 auto;aspect-ratio:1/1;display:grid;grid-template-columns:repeat(8,1fr);grid-template-rows:repeat(8,1fr);border-radius:6px;overflow:hidden;position:relative;box-shadow:0 6px 20px rgba(0,0,0,0.6);border:2px solid #2D333B;background:#739552;";
  const rows = Array.from({ length: 8 }, (_, i) => (flipped ? 7 - i : i));
  const cols = Array.from({ length: 8 }, (_, i) => (flipped ? 7 - i : i));
  const lastMv = appState.moves && appState.moves.length ? appState.moves[appState.moves.length - 1] : null;
  let chkNow = false;
  try { chkNow = isKingAttackedStrict(grid, appState.turn); } catch (e) {}

  rows.forEach((r, ri) => cols.forEach((c, ci) => {
    const sq = document.createElement("div");
    const isLight = (r + c) % 2 === 0;
    const ch = grid && grid[r] ? grid[r][c] : null;
    const isKingChk = chkNow && ch && ch.toLowerCase() === "k" && ((ch === "K") === (appState.turn === "w"));
    const isSel = appState.screen === "game" && appState.selected && appState.selected[0] === r && appState.selected[1] === c;
    const targetMv = (dots || []).find(mv => mv[2] === r && mv[3] === c);
    const isLast = lastMv && ((lastMv[0] === r && lastMv[1] === c) || (lastMv[2] === r && lastMv[3] === c));

    let bg = isLight ? "#EBECD0" : "#739552";
    if (appState.boardTheme === "wood") bg = isLight ? "#F0D9B5" : "#B58863";
    if (appState.boardTheme === "dark") bg = isLight ? "#4B5563" : "#262930";
    if (isSel || isLast) bg = isLight ? "#F5F682" : "#B9CA43";
    if (isKingChk) bg = "#E04F4F";

    sq.style.cssText = `background:${bg};display:flex;align-items:center;justify-content:center;position:relative;cursor:pointer;user-select:none;aspect-ratio:1/1;overflow:hidden;`;
    const coordColor = isLight ? (appState.boardTheme === "wood" ? "#B58863" : "#739552") : (appState.boardTheme === "wood" ? "#F0D9B5" : "#EBECD0");

    if (ci === 0) {
      const spR = document.createElement("span");
      spR.textContent = String(8 - r);
      spR.style.cssText = `position:absolute;top:2px;left:3px;font-size:10px;font-weight:800;color:${coordColor};pointer-events:none;line-height:1;z-index:1;`;
      sq.appendChild(spR);
    }
    if (ri === 7) {
      const spF = document.createElement("span");
      spF.textContent = "abcdefgh"[c];
      spF.style.cssText = `position:absolute;bottom:2px;right:3px;font-size:10px;font-weight:800;color:${coordColor};pointer-events:none;line-height:1;z-index:1;`;
      sq.appendChild(spF);
    }
    if (ch) {
      const key = (ch === ch.toUpperCase() ? "w" : "b") + ch.toUpperCase();
      const wrap = document.createElement("div");
      wrap.style.cssText = "width:84%;height:84%;display:flex;align-items:center;justify-content:center;pointer-events:none;z-index:2;";
      if (typeof SVG_PIECES !== "undefined" && SVG_PIECES[key]) {
        wrap.innerHTML = SVG_PIECES[key];
      } else {
        wrap.innerHTML = `<img src="assets/pieces/2d-matte/${key}.png" style="width:100%;height:100%;object-fit:contain">`;
      }
      sq.appendChild(wrap);
    }
    if (targetMv) {
      const dot = document.createElement("div");
      dot.style.cssText = ch
        ? "position:absolute;inset:6%;border-radius:50%;border:4px solid rgba(0,0,0,0.25);pointer-events:none;z-index:3;"
        : "width:30%;height:30%;border-radius:50%;background:rgba(0,0,0,0.22);pointer-events:none;z-index:3;";
      sq.appendChild(dot);
    }
    sq.onclick = () => tapSquare(r, c);
    board.appendChild(sq);
  }));

  let activePack = appState.hintArrow ? { options: [{ mv: appState.hintArrow }], selectedIdx: 0 } : pack;
  if (!activePack && appState.mode === 'trainer' && typeof computeCoachArrows === 'function') { try { const arr = computeCoachArrows(grid, appState.turn, []); if (arr && arr.length) activePack = { options: arr.map(a => ({ mv: [a.fromR, a.fromC, a.toR, a.toC] })), selectedIdx: 0 }; } catch(e){} }
  if (activePack && typeof buildArrowsV2 === "function") {
    try { board.insertAdjacentHTML("beforeend", buildArrowsV2(activePack)); } catch (e) {}
  }
  return board;
};

draw(); } });
      root.appendChild(oRow);
      addBtn(root, "← Вийти в меню", false, () => { stopOnlineV2(appState); appState.screen = "menu"; 
window.renderGridV2 = function(grid, dots, pack, flipped) {
  const board = document.createElement("div");
  board.style.cssText = "width:100%;max-width:410px;margin:0 auto;aspect-ratio:1/1;display:grid;grid-template-columns:repeat(8,1fr);grid-template-rows:repeat(8,1fr);border-radius:6px;overflow:hidden;position:relative;box-shadow:0 6px 20px rgba(0,0,0,0.6);border:2px solid #2D333B;background:#739552;";
  const rows = Array.from({ length: 8 }, (_, i) => (flipped ? 7 - i : i));
  const cols = Array.from({ length: 8 }, (_, i) => (flipped ? 7 - i : i));
  const lastMv = appState.moves && appState.moves.length ? appState.moves[appState.moves.length - 1] : null;
  let chkNow = false;
  try { chkNow = isKingAttackedStrict(grid, appState.turn); } catch (e) {}

  rows.forEach((r, ri) => cols.forEach((c, ci) => {
    const sq = document.createElement("div");
    const isLight = (r + c) % 2 === 0;
    const ch = grid && grid[r] ? grid[r][c] : null;
    const isKingChk = chkNow && ch && ch.toLowerCase() === "k" && ((ch === "K") === (appState.turn === "w"));
    const isSel = appState.screen === "game" && appState.selected && appState.selected[0] === r && appState.selected[1] === c;
    const targetMv = (dots || []).find(mv => mv[2] === r && mv[3] === c);
    const isLast = lastMv && ((lastMv[0] === r && lastMv[1] === c) || (lastMv[2] === r && lastMv[3] === c));

    let bg = isLight ? "#EBECD0" : "#739552";
    if (appState.boardTheme === "wood") bg = isLight ? "#F0D9B5" : "#B58863";
    if (appState.boardTheme === "dark") bg = isLight ? "#4B5563" : "#262930";
    if (isSel || isLast) bg = isLight ? "#F5F682" : "#B9CA43";
    if (isKingChk) bg = "#E04F4F";

    sq.style.cssText = `background:${bg};display:flex;align-items:center;justify-content:center;position:relative;cursor:pointer;user-select:none;aspect-ratio:1/1;overflow:hidden;`;
    const coordColor = isLight ? (appState.boardTheme === "wood" ? "#B58863" : "#739552") : (appState.boardTheme === "wood" ? "#F0D9B5" : "#EBECD0");

    if (ci === 0) {
      const spR = document.createElement("span");
      spR.textContent = String(8 - r);
      spR.style.cssText = `position:absolute;top:2px;left:3px;font-size:10px;font-weight:800;color:${coordColor};pointer-events:none;line-height:1;z-index:1;`;
      sq.appendChild(spR);
    }
    if (ri === 7) {
      const spF = document.createElement("span");
      spF.textContent = "abcdefgh"[c];
      spF.style.cssText = `position:absolute;bottom:2px;right:3px;font-size:10px;font-weight:800;color:${coordColor};pointer-events:none;line-height:1;z-index:1;`;
      sq.appendChild(spF);
    }
    if (ch) {
      const key = (ch === ch.toUpperCase() ? "w" : "b") + ch.toUpperCase();
      const wrap = document.createElement("div");
      wrap.style.cssText = "width:84%;height:84%;display:flex;align-items:center;justify-content:center;pointer-events:none;z-index:2;";
      if (typeof SVG_PIECES !== "undefined" && SVG_PIECES[key]) {
        wrap.innerHTML = SVG_PIECES[key];
      } else {
        wrap.innerHTML = `<img src="assets/pieces/2d-matte/${key}.png" style="width:100%;height:100%;object-fit:contain">`;
      }
      sq.appendChild(wrap);
    }
    if (targetMv) {
      const dot = document.createElement("div");
      dot.style.cssText = ch
        ? "position:absolute;inset:6%;border-radius:50%;border:4px solid rgba(0,0,0,0.25);pointer-events:none;z-index:3;"
        : "width:30%;height:30%;border-radius:50%;background:rgba(0,0,0,0.22);pointer-events:none;z-index:3;";
      sq.appendChild(dot);
    }
    sq.onclick = () => tapSquare(r, c);
    board.appendChild(sq);
  }));

  let activePack = appState.hintArrow ? { options: [{ mv: appState.hintArrow }], selectedIdx: 0 } : pack;
  if (!activePack && appState.mode === 'trainer' && typeof computeCoachArrows === 'function') { try { const arr = computeCoachArrows(grid, appState.turn, []); if (arr && arr.length) activePack = { options: arr.map(a => ({ mv: [a.fromR, a.fromC, a.toR, a.toC] })), selectedIdx: 0 }; } catch(e){} }
  if (activePack && typeof buildArrowsV2 === "function") {
    try { board.insertAdjacentHTML("beforeend", buildArrowsV2(activePack)); } catch (e) {}
  }
  return board;
};

draw(); });
    }

    const tip = document.createElement("div"); tip.className = "coach-tip";
    if (isLes) { tip.textContent = "🎯 Завдання: " + lesObj.goal; }
    else { tip.innerHTML = `<span class="ttt-badge ${lastMoveBadge.cls}">${lastMoveBadge.text}</span><br>${explainPositionPro(appState)}`; }
    root.appendChild(tip);
  }
  
}

window.addEventListener("load", () => {
  const jCode = new URLSearchParams(window.location.search).get("join");
  if (jCode && /^\d{4}$/.test(jCode)) {
    appState.screen = "online";
    appState.online.joinCode = jCode;
    joinRoomV2(appState);
  }
});
if (!window.__v2Clk) window.__v2Clk = setInterval(tickClock, 500);

window.renderGridV2 = function(grid, dots, pack, flipped) {
  const board = document.createElement("div");
  board.style.cssText = "width:100%;max-width:410px;margin:0 auto;aspect-ratio:1/1;display:grid;grid-template-columns:repeat(8,1fr);grid-template-rows:repeat(8,1fr);border-radius:6px;overflow:hidden;position:relative;box-shadow:0 6px 20px rgba(0,0,0,0.6);border:2px solid #2D333B;background:#739552;";
  const rows = Array.from({ length: 8 }, (_, i) => (flipped ? 7 - i : i));
  const cols = Array.from({ length: 8 }, (_, i) => (flipped ? 7 - i : i));
  const lastMv = appState.moves && appState.moves.length ? appState.moves[appState.moves.length - 1] : null;
  let chkNow = false;
  try { chkNow = isKingAttackedStrict(grid, appState.turn); } catch (e) {}

  rows.forEach((r, ri) => cols.forEach((c, ci) => {
    const sq = document.createElement("div");
    const isLight = (r + c) % 2 === 0;
    const ch = grid && grid[r] ? grid[r][c] : null;
    const isKingChk = chkNow && ch && ch.toLowerCase() === "k" && ((ch === "K") === (appState.turn === "w"));
    const isSel = appState.screen === "game" && appState.selected && appState.selected[0] === r && appState.selected[1] === c;
    const targetMv = (dots || []).find(mv => mv[2] === r && mv[3] === c);
    const isLast = lastMv && ((lastMv[0] === r && lastMv[1] === c) || (lastMv[2] === r && lastMv[3] === c));

    let bg = isLight ? "#EBECD0" : "#739552";
    if (appState.boardTheme === "wood") bg = isLight ? "#F0D9B5" : "#B58863";
    if (appState.boardTheme === "dark") bg = isLight ? "#4B5563" : "#262930";
    if (isSel || isLast) bg = isLight ? "#F5F682" : "#B9CA43";
    if (isKingChk) bg = "#E04F4F";

    sq.style.cssText = `background:${bg};display:flex;align-items:center;justify-content:center;position:relative;cursor:pointer;user-select:none;aspect-ratio:1/1;overflow:hidden;`;
    const coordColor = isLight ? (appState.boardTheme === "wood" ? "#B58863" : "#739552") : (appState.boardTheme === "wood" ? "#F0D9B5" : "#EBECD0");

    if (ci === 0) {
      const spR = document.createElement("span");
      spR.textContent = String(8 - r);
      spR.style.cssText = `position:absolute;top:2px;left:3px;font-size:10px;font-weight:800;color:${coordColor};pointer-events:none;line-height:1;z-index:1;`;
      sq.appendChild(spR);
    }
    if (ri === 7) {
      const spF = document.createElement("span");
      spF.textContent = "abcdefgh"[c];
      spF.style.cssText = `position:absolute;bottom:2px;right:3px;font-size:10px;font-weight:800;color:${coordColor};pointer-events:none;line-height:1;z-index:1;`;
      sq.appendChild(spF);
    }
    if (ch) {
      const key = (ch === ch.toUpperCase() ? "w" : "b") + ch.toUpperCase();
      const wrap = document.createElement("div");
      wrap.style.cssText = "width:84%;height:84%;display:flex;align-items:center;justify-content:center;pointer-events:none;z-index:2;";
      if (typeof SVG_PIECES !== "undefined" && SVG_PIECES[key]) {
        wrap.innerHTML = SVG_PIECES[key];
      } else {
        wrap.innerHTML = `<img src="assets/pieces/2d-matte/${key}.png" style="width:100%;height:100%;object-fit:contain">`;
      }
      sq.appendChild(wrap);
    }
    if (targetMv) {
      const dot = document.createElement("div");
      dot.style.cssText = ch
        ? "position:absolute;inset:6%;border-radius:50%;border:4px solid rgba(0,0,0,0.25);pointer-events:none;z-index:3;"
        : "width:30%;height:30%;border-radius:50%;background:rgba(0,0,0,0.22);pointer-events:none;z-index:3;";
      sq.appendChild(dot);
    }
    sq.onclick = () => tapSquare(r, c);
    board.appendChild(sq);
  }));

  let activePack = appState.hintArrow ? { options: [{ mv: appState.hintArrow }], selectedIdx: 0 } : pack;
  if (!activePack && appState.mode === 'trainer' && typeof computeCoachArrows === 'function') { try { const arr = computeCoachArrows(grid, appState.turn, []); if (arr && arr.length) activePack = { options: arr.map(a => ({ mv: [a.fromR, a.fromC, a.toR, a.toC] })), selectedIdx: 0 }; } catch(e){} }
  if (activePack && typeof buildArrowsV2 === "function") {
    try { board.insertAdjacentHTML("beforeend", buildArrowsV2(activePack)); } catch (e) {}
  }
  return board;
};

draw();
