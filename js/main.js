const appState = {
  screen: "menu", mode: "bot", botLevel: "med",
  boardTheme: localStorage.getItem("v2_btheme") || "classic",
  playerSide: "w", preOpening: "free", hintArrow: null, flipped: false,
  puzzleIdx: 0, puzzleSolved: parseInt(localStorage.getItem("v2_puzzles_ok") || "0", 10), puzzleHintShow: false,
  undoStack: [], timeId: "10+0", clockW: 600, clockB: 600, clockStarted: false, lastTick: Date.now(),
  over: false, summary: null, grid: startGrid(), turn: "w", castle: cloneCastle(FRESH_CASTLE),
  ep: null, halfMoves: 0, moves: [], reviewPly: 0, pack: null, selected: null,
  online: makeOnlineStateV2(), status: "Твій хід (білі)"
};

function makeBotReply() {
  const botSide = appState.playerSide === "w" ? "b" : "w";
  if ((appState.mode === "bot" || appState.mode === "trainer") && appState.turn === botSide && !appState.over) {
    const lvl = BOT_LEVELS_V2.find(x => x.id === appState.botLevel) || BOT_LEVELS_V2[1];
    const reply = searchBestMoveTimed(appState.grid, appState, botSide, lvl.depth, lvl.ms).move;
    if (reply) { stepPiece(appState.grid, reply, appState); appState.moves.push(reply); addMoveIncrement(appState, botSide); appState.turn = appState.playerSide; }
  }
}

function loadPuzzle(idx) {
  const p = TACTIC_PUZZLES_V2[idx % TACTIC_PUZZLES_V2.length];
  appState.screen = "game"; appState.mode = "puzzle"; appState.over = false; appState.flipped = false;
  appState.puzzleHintShow = false; appState.hintArrow = null; appState.grid = parsePuzzleGridV2(p.rows);
  appState.turn = "w"; appState.castle = { wK: false, wQ: false, bK: false, bQ: false };
  appState.ep = null; appState.halfMoves = 0; appState.moves = []; appState.undoStack = []; appState.selected = null;
  appState.status = p.title; draw();
}

function resetMatch(mode) {
  stopOnlineV2(appState);
  if (mode === "puzzle") { loadPuzzle(appState.puzzleIdx); return; }
  appState.screen = "game"; appState.mode = mode; appState.over = false; appState.summary = null;
  appState.flipped = (appState.playerSide === "b" && mode !== "solo");
  appState.grid = startGrid(); appState.turn = "w"; appState.castle = cloneCastle(FRESH_CASTLE);
  appState.ep = null; appState.halfMoves = 0; appState.moves = []; appState.undoStack = []; appState.selected = null; appState.hintArrow = null;
  syncClocksFromPreset(appState);
  const opObj = PRE_OPENINGS.find(o => o.id === appState.preOpening);
  if (opObj && opObj.seq.length) {
    for (let uci of opObj.seq) {
      const r1 = 8 - parseInt(uci[1], 10), c1 = uci.charCodeAt(0) - 97, r2 = 8 - parseInt(uci[3], 10), c2 = uci.charCodeAt(2) - 97;
      const mv = validMoves(appState.grid, appState.turn, appState).find(m => m[0] === r1 && m[1] === c1 && m[2] === r2 && m[3] === c2);
      if (mv) { stepPiece(appState.grid, mv, appState); appState.moves.push(mv); appState.turn = appState.turn === "w" ? "b" : "w"; }
    }
  }
  if (mode === "bot" || mode === "trainer") makeBotReply();
  appState.pack = mode === "trainer" ? buildTrainerPackV2(appState) : null;
  appState.status = appState.turn === appState.playerSide ? "Твій хід" : "Хід суперника";
  draw();
}

function tickClock() {
  if (appState.screen !== "game" || appState.over || !appState.clockStarted || appState.timeId === "off" || appState.mode === "puzzle") { appState.lastTick = Date.now(); return; }
  const now = Date.now(), dt = Math.min(2, (now - appState.lastTick) / 1000); appState.lastTick = now;
  if (appState.turn === "w") appState.clockW = Math.max(0, appState.clockW - dt); else appState.clockB = Math.max(0, appState.clockB - dt);
  if (appState.clockW <= 0 || appState.clockB <= 0) {
    const wFlag = appState.clockW <= 0;
    const sc = appState.mode === "online" ? ((wFlag ? "w" : "b") === appState.online.mySide ? 0 : 1) : (wFlag ? 0 : 1);
    finishV2Match(appState, sc, wFlag ? "Час білих вийшов" : "Час чорних вийшов"); draw(); return;
  }
  const wEl = document.getElementById("clk-w"), bEl = document.getElementById("clk-b");
  if (wEl) wEl.textContent = fmtTime(appState.clockW); if (bEl) bEl.textContent = fmtTime(appState.clockB);
}

function tapSquare(r, c) {
  if (appState.over || appState.screen !== "game") return;
  if (appState.mode === "online" && appState.turn !== appState.online.mySide) return;
  const leg = validMoves(appState.grid, appState.turn, appState);
  if (appState.selected) {
    const [sr, sc] = appState.selected;
    const mv = leg.find(m => m[0] === sr && m[1] === sc && m[2] === r && m[3] === c);
    if (mv) {
      appState.hintArrow = null;
      if (appState.mode === "puzzle") {
        const p = TACTIC_PUZZLES_V2[appState.puzzleIdx % TACTIC_PUZZLES_V2.length];
        if (mv[0] === p.sol[0] && mv[1] === p.sol[1] && mv[2] === p.sol[2] && mv[3] === p.sol[3]) {
          stepPiece(appState.grid, mv, appState); V2Audio.play("check"); appState.selected = null; appState.over = true;
          appState.puzzleSolved++; localStorage.setItem("v2_puzzles_ok", String(appState.puzzleSolved));
          appState.status = "✅ Правильно! Задачу вирішено!";
        } else { V2Audio.play("capture"); appState.selected = null; appState.status = "❌ Неточний хід. Натисни «Підказка»"; }
        draw(); return;
      }
      if (appState.mode !== "online") pushUndoSnap(appState);
      const isCap = !!appState.grid[r][c], mover = appState.turn;
      stepPiece(appState.grid, mv, appState); appState.moves.push(mv);
      if (appState.mode === "online") sendOnlineV2(appState, { type: "move", mv });
      if (!appState.clockStarted) { appState.clockStarted = true; appState.lastTick = Date.now(); }
      addMoveIncrement(appState, mover); appState.selected = null; appState.turn = mover === "w" ? "b" : "w";
      makeBotReply();
      const nextLeg = validMoves(appState.grid, appState.turn, appState), chk = isKingAttackedStrict(appState.grid, appState.turn);
      V2Audio.play(chk ? "check" : (isCap ? "capture" : "move"));
      if (!nextLeg.length) {
        const sc = !chk ? 0.5 : (appState.mode === "online" ? (appState.turn !== appState.online.mySide ? 1 : 0) : (appState.turn !== appState.playerSide ? 1 : 0));
        finishV2Match(appState, sc, chk ? "Мат" : "Пат");
      } else {
        appState.pack = appState.mode === "trainer" ? buildTrainerPackV2(appState) : null;
        appState.status = appState.mode === "online" ? (appState.turn === appState.online.mySide ? "Онлайн: твій хід" : "Онлайн: хід суперника") : (chk ? "Шах! Твій хід" : "Твій хід");
      }
      draw(); return;
    }
  }
  const ch = appState.grid[r][c];
  appState.selected = ch && ((ch === ch.toUpperCase()) === (appState.turn === "w")) ? [r, c] : null;
  draw();
}

function renderGridV2(grid, dots, pack, flipped) {
  const board = document.createElement("div");
  board.className = "board theme-" + appState.boardTheme;
  const rows = Array.from({ length: 8 }, (_, i) => (flipped ? 7 - i : i));
  const cols = Array.from({ length: 8 }, (_, i) => (flipped ? 7 - i : i));
  const lastMv = appState.moves.length ? appState.moves[appState.moves.length - 1] : null;
  rows.forEach((r, ri) => cols.forEach((c, ci) => {
    const sq = document.createElement("div");
    const isLight = (r + c) % 2 === 0;
    const isSel = appState.screen === "game" && appState.selected && appState.selected[0] === r && appState.selected[1] === c;
    const isDot = dots.some(m => m[2] === r && m[3] === c);
    const isLast = lastMv && ((lastMv[0] === r && lastMv[1] === c) || (lastMv[2] === r && lastMv[3] === c));
    sq.className = "sq " + (isLight ? "light" : "dark") + (isSel ? " sel" : "") + (isDot ? " dot" : "") + (isLast ? " last-mv" : "");
    if (ci === 0) sq.insertAdjacentHTML("beforeend", `<span class="coord-r">${8 - r}</span>`);
    if (ri === 7) sq.insertAdjacentHTML("beforeend", `<span class="coord-f">${"abcdefgh"[c]}</span>`);
    const ch = grid[r][c];
    if (ch) { const key = (ch === ch.toUpperCase() ? "w" : "b") + ch.toUpperCase(); sq.innerHTML += `<img src="assets/pieces/2d-matte/${key}.png" alt="${key}">`; }
    sq.onclick = () => tapSquare(r, c);
    board.appendChild(sq);
  }));
  const activePack = appState.hintArrow ? { options: [{ mv: appState.hintArrow }], selectedIdx: 0 } : pack;
  if (activePack) board.insertAdjacentHTML("beforeend", buildArrowsV2(activePack));
  return board;
}

function addBtn(parent, label, primary, fn) {
  const b = document.createElement("button"); b.type = "button"; b.className = "btn" + (primary ? " primary" : ""); b.textContent = label; b.onclick = fn; parent.appendChild(b);
}

function draw() {
  const root = document.getElementById("app"); if (!root) return;
  document.body.className = appState.screen === "menu" ? "is-menu" : "";
  root.innerHTML = "";
  const sc = appState.screen;
  if (sc === "menu") {
    root.innerHTML = `<h1 class="title" style="text-shadow:0 2px 10px rgba(0,0,0,.95)">MATEUS CHESS</h1><p class="sub" style="color:#E5E7EB;text-shadow:0 1px 6px rgba(0,0,0,.95)">—  ШАХОВИЙ ТРЕНАЖЕР І ОНЛАЙН АРЕНА  —</p>`;
    addBtn(root, "Грати та тренуватись", true, () => { appState.screen = "play"; draw(); });
    addBtn(root, "Онлайн гра з другом", false, () => { appState.screen = "online"; draw(); });
    addBtn(root, `Тактичні задачі (${appState.puzzleSolved} вирішено)`, false, () => resetMatch("puzzle"));
    addBtn(root, "Теорія та дебюти", false, () => { appState.screen = "theory"; draw(); });
    addBtn(root, "Профіль і статистика", false, () => { appState.screen = "profile"; draw(); });
  } else if (sc === "play") {
    root.innerHTML = `<h1 class="title">НАЛАШТУВАННЯ ПАРТІЇ</h1><p class="sub">—  БОТ, ДЕБЮТ, КОЛІР І ДОШКА  —</p>`;
    const topGrid = document.createElement("div"); topGrid.className = "tr-grid";
    BOT_LEVELS_V2.forEach(l => {
      const p = document.createElement("button"); p.className = "tc-pill" + (appState.botLevel === l.id ? " on" : "");
      p.textContent = "Бот: " + l.label; p.onclick = () => { appState.botLevel = l.id; draw(); }; topGrid.appendChild(p);
    });
    root.appendChild(topGrid);
    const opBox = document.createElement("div"); opBox.className = "tc-box"; opBox.innerHTML = `<div class="tc-lbl">Стартовий дебют</div>`;
    const opGrid = document.createElement("div"); opGrid.className = "tr-grid";
    PRE_OPENINGS.forEach(o => {
      const b = document.createElement("button"); b.className = "tc-pill" + (appState.preOpening === o.id ? " on" : "");
      b.textContent = o.name; b.onclick = () => { appState.preOpening = o.id; draw(); }; opGrid.appendChild(b);
    });
    opBox.appendChild(opGrid); root.appendChild(opBox);
    const sideRow = document.createElement("div"); sideRow.className = "tc-grid";
    addBtn(sideRow, "За білих", appState.playerSide === "w", () => { appState.playerSide = "w"; draw(); });
    addBtn(sideRow, "За чорних", appState.playerSide === "b", () => { appState.playerSide = "b"; draw(); });
    const thNames = { classic: "Дошка: Класика", wood: "Дошка: Дерево", dark: "Дошка: Темна" }, thOrder = ["classic", "wood", "dark"];
    addBtn(sideRow, thNames[appState.boardTheme], false, () => { appState.boardTheme = thOrder[(thOrder.indexOf(appState.boardTheme) + 1) % 3]; localStorage.setItem("v2_btheme", appState.boardTheme); draw(); });
    root.appendChild(sideRow);
    root.appendChild(renderTimePicker(appState, draw));
    addBtn(root, "▶ Грати з ботом", true, () => resetMatch("bot"));
    addBtn(root, "🎯 Тренажер зі стрілками", false, () => resetMatch("trainer"));
    addBtn(root, "👥 Гра удвох на одному екрані", false, () => resetMatch("solo"));
    addBtn(root, "Назад у меню", false, () => { appState.screen = "menu"; draw(); });
  } else if (sc === "online") {
    renderOnlineScreenV2(root, appState);
    if (appState.online.code) {
      const shareUrl = window.location.origin + window.location.pathname + "?join=" + appState.online.code;
      addBtn(root, "📋 Скопіювати посилання для друга", true, () => { navigator.clipboard?.writeText(shareUrl); alert("Посилання скопійовано! Надішли другу:\n" + shareUrl); });
    }
  } else if (sc === "profile") {
    const prof = readV2Profile();
    root.innerHTML = `<h1 class="title">ПРОФІЛЬ</h1><p class="sub">—  ${prof.elo} ELO  —</p>`;
    const inp = document.createElement("input"); inp.className = "v2-inp"; inp.placeholder = "Твій нікнейм"; inp.value = prof.name; inp.oninput = () => saveV2ProfileName(inp.value); root.appendChild(inp);
    const box = document.createElement("div"); box.className = "tr-box tr-note"; box.textContent = `Перемог: ${prof.w} · Нічиїх: ${prof.d} · Поразок: ${prof.l} · Задач вирішено: ${appState.puzzleSolved}`; root.appendChild(box);
    addBtn(root, "Назад", true, () => { appState.screen = "menu"; draw(); });
  } else if (sc === "theory") {
    root.innerHTML = `<h1 class="title">ТЕОРІЯ І ДЕБЮТИ</h1><p class="sub">—  НАТИСНИ, ЩОБ РОЗІГРАТИ НА ДОШЦІ  —</p>`;
    OPENING_BOOK_LINES.forEach(op => {
      const card = document.createElement("div"); card.className = "tr-box";
      card.innerHTML = `<div class="tr-head">${op.name}</div><div class="tr-note">${op.idea}</div>`;
      const goBtn = document.createElement("button"); goBtn.className = "tc-pill on"; goBtn.textContent = "▶ Розіграти на дошці";
      goBtn.onclick = () => { const f = PRE_OPENINGS.find(x => x.seq.join("") === op.seq.join("")); appState.preOpening = f ? f.id : "free"; resetMatch("trainer"); };
      card.appendChild(goBtn); root.appendChild(card);
    });
    addBtn(root, "Назад у меню", true, () => { appState.screen = "menu"; draw(); });
  }
  else {
    const isOn = appState.mode === "online", isPuz = appState.mode === "puzzle", mySide = isOn ? appState.online.mySide : appState.playerSide;
    if (!isPuz) { const mat = document.createElement("div"); mat.className = "mat-bar"; mat.textContent = calcMaterialInfo(appState.grid, mySide); root.appendChild(mat); }
    if (appState.timeId !== "off" && !isPuz) {
      const bar = document.createElement("div"); bar.className = "clocks";
      bar.innerHTML = `<div class="clk ${appState.turn === "b" ? "turn" : ""}"><span>Чорні</span><span id="clk-b">${fmtTime(appState.clockB)}</span></div><div class="clk ${appState.turn === "w" ? "turn" : ""}"><span>Білі</span><span id="clk-w">${fmtTime(appState.clockW)}</span></div>`;
      root.appendChild(bar);
    }
    const leg = validMoves(appState.grid, appState.turn, appState);
    const dots = appState.selected ? leg.filter(m => m[0] === appState.selected[0] && m[1] === appState.selected[1]) : [];
    const puzObj = isPuz ? TACTIC_PUZZLES_V2[appState.puzzleIdx % TACTIC_PUZZLES_V2.length] : null;
    const hintPack = (isPuz && appState.puzzleHintShow) ? { options: [{ mv: puzObj.sol }], selectedIdx: 0 } : null;
    root.appendChild(renderGridV2(appState.grid, dots, isPuz ? hintPack : (appState.mode === "trainer" ? appState.pack : null), isOn ? appState.online.mySide === "b" : appState.flipped));
    if (appState.mode === "trainer") root.appendChild(renderTrainerPanelV2(appState, draw));
    addBtn(root, "Меню", false, () => { if (isOn) stopOnlineV2(appState); appState.screen = "menu"; draw(); });
    if (isPuz) {
      const pRow = document.createElement("div"); pRow.className = "row-2";
      addBtn(pRow, "💡 Підказка", false, () => { appState.puzzleHintShow = true; draw(); });
      addBtn(pRow, "Наступна задача ›", true, () => { appState.puzzleIdx++; loadPuzzle(appState.puzzleIdx); });
      root.appendChild(pRow);
    } else if (!isOn) {
      const t4 = document.createElement("div"); t4.className = "tools-4";
      addBtn(t4, "Назад", false, () => undoLastMoveV2(appState, draw));
      addBtn(t4, "Повернути", false, () => { appState.flipped = !appState.flipped; draw(); });
      addBtn(t4, "Підказка", false, () => { const best = searchBestMoveTimed(appState.grid, appState, appState.turn, 3, 220).move; if (best) { appState.hintArrow = best; draw(); } });
      addBtn(t4, "Заново", false, () => resetMatch(appState.mode));
      root.appendChild(t4);
    } else {
      const oRow = document.createElement("div"); oRow.className = "row-2";
      addBtn(oRow, "Нічия", false, () => { if (!appState.over) sendOnlineV2(appState, { type: "draw_offer" }); });
      addBtn(oRow, "Здатися", false, () => { if (!appState.over) { sendOnlineV2(appState, { type: "resign" }); finishV2Match(appState, 0, "Здача партії"); draw(); } });
      root.appendChild(oRow);
    }
    const tip = document.createElement("div"); tip.className = "coach-tip";
    tip.textContent = isPuz ? (appState.puzzleHintShow ? puzObj.hint : appState.status) : getCoachAdvice(appState);
    root.appendChild(tip);
  }
  mountV2Overlays(appState);
}

window.addEventListener("load", () => {
  const jCode = new URLSearchParams(window.location.search).get("join");
  if (jCode && /^\d{4}$/.test(jCode)) { appState.screen = "online"; appState.online.joinCode = jCode; joinRoomV2(appState); }
});
if (!window.__v2Clk) window.__v2Clk = setInterval(tickClock, 500);
draw();
