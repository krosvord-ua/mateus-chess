// 1. Оцінка кожного ходу у стилі Take Take Take (Сильний хід / Зівок / Захист)
let lastMoveBadge = { cls: "ttt-neutral", text: "♟️ Початок бою", note: "Обери фігуру та зроби перший хід." };

function evaluateMoveStory(prevEval, newEval, isCheck, isCapture) {
  const delta = newEval - prevEval;
  if (isCheck && delta >= -40) {
    return { cls: "ttt-brilliant", text: "🔥 Агресивний шах!", note: "Ти змушуєш короля суперника захищатися і захоплюєш ініціативу." };
  }
  if (delta >= 140) {
    return { cls: "ttt-brilliant", text: "💎 Блискучий удар!", note: "Ти виграв матеріал або створив вирішальну атаку!" };
  }
  if (delta <= -180) {
    return { cls: "ttt-blunder", text: "⚠️ Зівок під бій!", note: "Обережно! Після цього ходу суперник може виграти твою фігуру." };
  }
  if (isCapture) {
    return { cls: "ttt-good", text: "⚔️ Розмін на полі", note: "Беру — б'ю! Перевір, чи не залишилися фігури без захисту." };
  }
  if (delta >= 35) {
    return { cls: "ttt-good", text: "👍 Сильний позиційний хід", note: "Твої фігури стали активнішими і контролюють більше полів." };
  }
  return { cls: "ttt-neutral", text: "🛡️ Спокійний розвиток", note: "Підготовка сил перед вирішальним наступом." };
}

// 2. Радар розмінів «Беру — Б'ю» на вибраній клітинці
function getSquareRadar(grid, r, c, mySide) {
  const ch = grid[r][c];
  if (!ch) return null;
  const sq = sqName(r, c).toUpperCase();
  const oppSide = mySide === "w" ? "b" : "w";
  let myAtk = 0, oppAtk = 0;

  // Перевіряємо, скільки фігур кожної сторони дивиться на цю клітинку
  for (let rr = 0; rr < 8; rr++) for (let cc = 0; cc < 8; cc++) {
    const p = grid[rr][cc];
    if (!p || (rr === r && cc === c)) continue;
    const pSide = p === p.toUpperCase() ? "w" : "b";
    const temp = copyG(grid);
    temp[r][c] = pSide === "w" ? "p" : "P";
    const mvs = validMoves(temp, pSide, { castle: { wK: false, wQ: false, bK: false, bQ: false }, ep: null });
    if (mvs.some(m => m[0] === rr && m[1] === cc && m[2] === r && m[3] === c)) {
      if (pSide === mySide) myAtk++; else oppAtk++;
    }
  }
  const isEnemy = (ch === ch.toUpperCase()) !== (mySide === "w");
  if (isEnemy) {
    if (myAtk === 0) return `📡 Радар клітинки ${sq}: фігура суперника поза зоною твого удару.`;
    if (myAtk > oppAtk) return `📡 Радар ${sq}: Б'ють твоїх: ${myAtk} | Захищають: ${oppAtk} — ✅ Взяття вигідне тобі!`;
    if (myAtk === oppAtk) return `📡 Радар ${sq}: Б'ють: ${myAtk} | Захищають: ${oppAtk} — ⚖️ Рівний розмін.`;
    return `📡 Радар ${sq}: Б'ють: ${myAtk} | Захищають: ${oppAtk} — 🛑 Не бий, фігура надійно захищена!`;
  } else {
    if (oppAtk === 0) return `🛡️ Твоя фігура на ${sq} у безпеці (атак суперника: 0).`;
    if (myAtk >= oppAtk) return `🛡️ Поле ${sq} під атакою (${oppAtk}), але ти тримаєш оборону (${myAtk} захисників).`;
    return `🚨 ТРИВОГА на ${sq}! Атакують: ${oppAtk}, захищають: ${myAtk} — рятуй фігуру або підведи захист!`;
  }
}

// 3. Шкала переваги у відсотках (50% = рівність)
function getEvalPercent(grid) {
  const sc = typeof fastStaticEval === "function" ? fastStaticEval(grid, "w") : 0;
  const clamped = Math.max(-900, Math.min(900, sc));
  return Math.round(50 + (clamped / 900) * 45);
}

const LEGEND_STORIES = [
  {
    level: "👑 Партія легенд · Пол Морфі (1858)",
    title: "Оперна партія: Жертва ферзя заради мату",
    desc: "Справжній фінал у Паризькій опері! Білі віддають ферзя на b8 (Фb8+ Кxb8), заманюючи коня і відкриваючи смертельний мат турою Тd8#!",
    goal: "Пожертвуй ферзя (b4 → b8) з шахом королю e8!",
    fromR: 4, fromC: 1, toR: 0, toC: 1,
    rows: ["....kb..","p..n.ppp","..p.p...","........","BQ..P...","........","PPP..PPP","..KR...."]
  },
  {
    level: "👑 Партія легенд · Магнус Карлсен",
    title: "Удар чемпіона: Мат на h7 під захистом коня",
    desc: "Білий кінь на g5 надійно тримає поле h7, а тура f8 забирає останній шлях відступу чорного короля.",
    goal: "Забери пішак h7 ферзем (g6 → h7) — це чистий мат!",
    fromR: 2, fromC: 6, toR: 1, toC: 7,
    rows: [".....rk.",".....ppp","......Q.","......N.","........","........",".....PPP","......K."]
  },
  {
    level: "👑 Партія легенд · Гаррі Каспаров",
    title: "Подвійний удар у центрі дошки",
    desc: "Класичний прийом чемпіонів: ферзь виходить у центр і одночасно атакує короля g8 та незахищену туру a7.",
    goal: "Зроби вилку ферзем з d4 на g7 (d4 → g7)!",
    fromR: 4, fromC: 3, toR: 1, toC: 6,
    rows: ["......k.","r....p.p","........","........","...Q....","........",".....PPP","......K."]
  }
];

if (typeof ACADEMY_LESSONS !== "undefined") {
  LEGEND_STORIES.forEach(st => ACADEMY_LESSONS.push(st));
}
