const RANK_LABELS = {
  1: "A", 2: "2", 3: "3", 4: "4", 5: "5", 6: "6", 7: "7",
  8: "8", 9: "9", 10: "10", 11: "J", 12: "Q", 13: "K", 14: "CLEAR!"
};

const state = {
  mode: "CPU",
  cpuLevel: "NORMAL",
  rolePref: "RANDOM",
  turn: 1,
  phase: "TITLE",
  chaser: { name: "追い", isCpu: false, red: 1, black: 1, suitRed: "♥", suitBlack: "♠", selected: null },
  runner: { name: "逃げ", isCpu: true, red: 1, black: 1, suitRed: "♦", suitBlack: "♣", selected: null },
  lastResultText: "",
  winner: null
};

const rulesModal = document.getElementById("rules-modal");
document.getElementById("btn-open-rules").addEventListener("click", () => rulesModal.classList.add("active"));
document.getElementById("btn-open-rules-main").addEventListener("click", () => rulesModal.classList.add("active"));
document.getElementById("btn-close-rules").addEventListener("click", () => rulesModal.classList.remove("active"));
document.getElementById("btn-close-rules-bottom").addEventListener("click", () => rulesModal.classList.remove("active"));
rulesModal.addEventListener("click", (e) => {
  if (e.target === rulesModal) rulesModal.classList.remove("active");
});

function setupOptionGroup(groupId, stateKey) {
  const container = document.getElementById(groupId);
  container.querySelectorAll(".btn-choice").forEach(btn => {
    btn.addEventListener("click", () => {
      container.querySelectorAll(".btn-choice").forEach(b => b.classList.remove("selected"));
      btn.classList.add("selected");
      state[stateKey] = btn.dataset.value;
      if (groupId === "mode-select") {
        const isCpu = state.mode === "CPU";
        document.getElementById("cpu-options").style.display = isCpu ? "flex" : "none";
        document.getElementById("role-options").style.display = isCpu ? "flex" : "none";
        document.getElementById("p1-name-label").textContent = isCpu ? "あなたの名前（空欄可）" : "追いの名前（空欄可）";
        document.getElementById("input-p1-name").placeholder = isCpu ? "あなた" : "追い";
        document.getElementById("p2-name-wrapper").style.display = isCpu ? "none" : "flex";
      }
    });
  });
}

setupOptionGroup("mode-select", "mode");
setupOptionGroup("cpu-level-select", "cpuLevel");
setupOptionGroup("role-select", "rolePref");

document.getElementById("btn-start").addEventListener("click", startGame);
document.getElementById("btn-quit").addEventListener("click", () => {
  state.phase = "TITLE";
  switchScreen("screen-title");
});

window.addEventListener("keydown", (e) => {
  if (e.code === "Space" && state.phase !== "TITLE" && !rulesModal.classList.contains("active")) {
    const actionBtn = document.getElementById("primary-action-btn");
    if (actionBtn && !actionBtn.disabled) {
      e.preventDefault();
      actionBtn.click();
    }
  }
});

function switchScreen(id) {
  document.querySelectorAll(".screen").forEach(s => s.classList.remove("active"));
  document.getElementById(id).classList.add("active");
}

function startGame() {
  state.turn = 1;
  state.winner = null;
  state.lastResultText = "";

  let p1IsChaser = true;
  if (state.rolePref === "RUNNER") p1IsChaser = false;
  if (state.rolePref === "RANDOM") p1IsChaser = Math.random() < 0.5;

  const cpuLabelMap = { EASY: "よわい", NORMAL: "ふつう", HARD: "つよい" };
  const rawP1 = document.getElementById("input-p1-name").value.trim();
  const rawP2 = document.getElementById("input-p2-name").value.trim();

  if (state.mode === "CPU") {
    const p1Name = rawP1 || "あなた";
    const cpuName = `CPU(${cpuLabelMap[state.cpuLevel]})`;
    state.chaser = {
      name: p1IsChaser ? p1Name : cpuName,
      isCpu: !p1IsChaser,
      red: 1, black: 1, suitRed: "♥", suitBlack: "♠", selected: null
    };
    state.runner = {
      name: !p1IsChaser ? p1Name : cpuName,
      isCpu: p1IsChaser,
      red: 1, black: 1, suitRed: "♦", suitBlack: "♣", selected: null
    };
  } else {
    const p1Name = rawP1 || "プレイヤー1";
    const p2Name = rawP2 || "プレイヤー2";
    state.chaser = {
      name: p1IsChaser ? p1Name : p2Name,
      isCpu: false,
      red: 1, black: 1, suitRed: "♥", suitBlack: "♠", selected: null
    };
    state.runner = {
      name: !p1IsChaser ? p1Name : p2Name,
      isCpu: false,
      red: 1, black: 1, suitRed: "♦", suitBlack: "♣", selected: null
    };
  }

  document.getElementById("battle-log").innerHTML = "";
  addLog(`対戦開始！ 追い：${state.chaser.name} ／ 逃げ：${state.runner.name}`);
  switchScreen("screen-game");
  beginTurn();
}

function beginTurn() {
  state.chaser.selected = null;
  state.runner.selected = null;
  updateBoardUI();

  if (state.mode === "CPU") {
    state.phase = state.chaser.isCpu ? "RUNNER_SELECT" : "CHASER_SELECT";
  } else {
    state.phase = "CHASER_READY";
  }
  renderPhase();
}

function updateBoardUI() {
  document.getElementById("turn-display").textContent = `ターン ${state.turn}`;
  document.getElementById("chaser-name").textContent = state.chaser.name;
  document.getElementById("runner-name").textContent = state.runner.name;

  document.getElementById("chaser-red").textContent = `${state.chaser.suitRed} ${RANK_LABELS[state.chaser.red]}`;
  document.getElementById("chaser-black").textContent = `${state.chaser.suitBlack} ${RANK_LABELS[state.chaser.black]}`;
  document.getElementById("runner-red").textContent = `${state.runner.suitRed} ${RANK_LABELS[state.runner.red]}`;
  document.getElementById("runner-black").textContent = `${state.runner.suitBlack} ${RANK_LABELS[state.runner.black]}`;

  const hasHighCard =
    state.chaser.red >= 11 || state.chaser.black >= 11 ||
    state.runner.red >= 11 || state.runner.black >= 11;
  document.getElementById("powerup-badge").classList.toggle("visible", hasHighCard);
}

function renderPhase() {
  const container = document.getElementById("phase-container");

  if (state.phase === "CHASER_READY" || state.phase === "RUNNER_READY") {
    const targetPlayer = state.phase === "CHASER_READY" ? state.chaser : state.runner;
    const roleLabel = state.phase === "CHASER_READY" ? "追い" : "逃げ";
    container.innerHTML = `
      <div class="blind-box">
        <h2>【${roleLabel}】${targetPlayer.name} の番です</h2>
        <p>相手が画面を見ていないことを確認して、<br>下のボタンをタップ（またはクリック）してください</p>
        <button type="button" id="primary-action-btn" class="btn-primary" style="max-width: 300px;">
          画面を見る
        </button>
      </div>
    `;
    document.getElementById("primary-action-btn").addEventListener("click", () => {
      state.phase = state.phase === "CHASER_READY" ? "CHASER_SELECT" : "RUNNER_SELECT";
      renderPhase();
    });
    return;
  }

  if (state.phase === "CHASER_SELECT" || state.phase === "RUNNER_SELECT") {
    const isChaser = state.phase === "CHASER_SELECT";
    const actor = isChaser ? state.chaser : state.runner;
    const roleLabel = isChaser ? "追い" : "逃げ";

    container.innerHTML = `
      <div class="action-area">
        <div class="action-title">【${roleLabel}】${actor.name}：出すカードを選択</div>
        <div class="hand-cards">
          <button type="button" class="card-btn red" data-card="RED">
            <div class="card-corner">${actor.suitRed}<br>${RANK_LABELS[actor.red]}</div>
            <div class="card-center">${actor.suitRed}</div>
            <div class="card-label">赤 (${RANK_LABELS[actor.red]})</div>
          </button>
          <button type="button" class="card-btn black" data-card="BLACK">
            <div class="card-corner">${actor.suitBlack}<br>${RANK_LABELS[actor.black]}</div>
            <div class="card-center">${actor.suitBlack}</div>
            <div class="card-label">黒 (${RANK_LABELS[actor.black]})</div>
          </button>
          <button type="button" class="card-btn joker" data-card="JOKER">
            <div class="card-corner">★<br>JK</div>
            <div class="card-center">🃏</div>
            <div class="card-label">JOKER</div>
          </button>
        </div>
        <div style="margin-top: 16px;">
          <button type="button" id="primary-action-btn" class="btn-primary" style="max-width: 300px;" disabled>
            決定する
          </button>
        </div>
      </div>
    `;

    let currentChoice = null;
    const confirmBtn = document.getElementById("primary-action-btn");
    container.querySelectorAll(".card-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        container.querySelectorAll(".card-btn").forEach(b => b.classList.remove("selected"));
        btn.classList.add("selected");
        currentChoice = btn.dataset.card;
        confirmBtn.disabled = false;
      });
    });

    confirmBtn.addEventListener("click", () => {
      if (!currentChoice) return;
      actor.selected = currentChoice;

      if (state.mode === "CPU") {
        if (state.chaser.isCpu) state.chaser.selected = decideCpuCard(state.chaser, state.runner, true);
        if (state.runner.isCpu) state.runner.selected = decideCpuCard(state.runner, state.chaser, false);
        startRevealPhase();
      } else {
        if (state.phase === "CHASER_SELECT") {
          state.phase = "RUNNER_READY";
          renderPhase();
        } else {
          startRevealPhase();
        }
      }
    });
    return;
  }

  if (state.phase === "REVEAL") {
    container.innerHTML = `
      <div class="reveal-box">
        <div style="font-weight: bold; color: var(--text-muted);">せーの……</div>
        <div class="countdown-text" id="countdown-num">3</div>
      </div>
    `;
    let count = 3;
    const timer = setInterval(() => {
      count--;
      const el = document.getElementById("countdown-num");
      if (!el) {
        clearInterval(timer);
        return;
      }
      if (count > 0) {
        el.textContent = count;
      } else {
        clearInterval(timer);
        resolveTurn();
      }
    }, 300);
    return;
  }

  if (state.phase === "RESULT") {
    const winRole = state.winner === "CHASER" ? "追い" : "逃げ";
    const winPlayer = state.winner === "CHASER" ? state.chaser : state.runner;
    container.innerHTML = `
      <div class="reveal-box" style="border: 2px solid var(--accent);">
        <h2 style="color: var(--accent); font-size: clamp(1.25rem, 4vw, 1.6rem); margin-bottom: 10px;">
          🎉 【${winRole}】${winPlayer.name} の勝利！ 🎉
        </h2>
        <div class="result-banner" style="margin-bottom: 18px;">${state.lastResultText}</div>
        <button type="button" id="btn-rematch" class="btn-primary" style="max-width: 280px;">もう一戦あそぶ</button>
      </div>
    `;
    document.getElementById("btn-rematch").addEventListener("click", startGame);
  }
}

function startRevealPhase() {
  state.phase = "REVEAL";
  renderPhase();
}

function getHighestColor(target, actor) {
  if (target.red > target.black) return "RED";
  if (target.black > target.red) return "BLACK";
  if (actor.red < actor.black) return "RED";
  if (actor.black < actor.red) return "BLACK";
  return Math.random() < 0.5 ? "RED" : "BLACK";
}

function getLowestColor(actor) {
  if (actor.red < actor.black) return "RED";
  if (actor.black < actor.red) return "BLACK";
  return Math.random() < 0.5 ? "RED" : "BLACK";
}

function formatCardBadge(player, card) {
  if (card === "RED") return `<span style="color:#fb7185">${player.suitRed}${RANK_LABELS[player.red]}</span>`;
  if (card === "BLACK") return `<span style="color:#e2e8f0">${player.suitBlack}${RANK_LABELS[player.black]}</span>`;
  return `<span style="color:#c084fc">🃏JOKER</span>`;
}

function resolveTurn() {
  const cCard = state.chaser.selected;
  const rCard = state.runner.selected;
  const isMatch = cCard === rCard;

  const cDisplay = formatCardBadge(state.chaser, cCard);
  const rDisplay = formatCardBadge(state.runner, rCard);

  let resultDesc = "";

  if (isMatch) {
    if (cCard === "RED" || cCard === "BLACK") {
      const prev = cCard === "RED" ? state.chaser.red : state.chaser.black;
      if (cCard === "RED") state.chaser.red++;
      else state.chaser.black++;
      const suit = cCard === "RED" ? state.chaser.suitRed : state.chaser.suitBlack;
      const next = cCard === "RED" ? state.chaser.red : state.chaser.black;
      resultDesc = `同じ種類！<strong>追い</strong>の ${suit}${RANK_LABELS[prev]} がクリアされ、次は <strong>${RANK_LABELS[next]}</strong> へ！`;
    } else {
      const hasEndgameBonus = state.runner.red >= 11 || state.runner.black >= 11;
      const targetColor = getHighestColor(state.runner, state.chaser);
      const suit = targetColor === "RED" ? state.runner.suitRed : state.runner.suitBlack;

      if (targetColor === "RED") state.runner.red = Math.max(1, state.runner.red - 2);
      else state.runner.black = Math.max(1, state.runner.black - 2);

      resultDesc = `JOKER一致！<strong>逃げ</strong>の ${suit} を <strong>-2</strong> 後退させた！`;

      if (hasEndgameBonus) {
        const boostColor = getLowestColor(state.chaser);
        const boostSuit = boostColor === "RED" ? state.chaser.suitRed : state.chaser.suitBlack;
        if (boostColor === "RED") state.chaser.red++;
        else state.chaser.black++;
        resultDesc += `<br>🔥 終盤JOKER強化発動！<strong>追い</strong>の ${boostSuit} も <strong>+1</strong> 前進！`;
      }
    }
  } else {
    if (rCard === "RED" || rCard === "BLACK") {
      const prev = rCard === "RED" ? state.runner.red : state.runner.black;
      if (rCard === "RED") state.runner.red++;
      else state.runner.black++;
      const suit = rCard === "RED" ? state.runner.suitRed : state.runner.suitBlack;
      const next = rCard === "RED" ? state.runner.red : state.runner.black;
      resultDesc = `違う種類！<strong>逃げ</strong>の ${suit}${RANK_LABELS[prev]} がクリアされ、次は <strong>${RANK_LABELS[next]}</strong> へ！`;
    } else {
      const hasEndgameBonus = state.chaser.red >= 11 || state.chaser.black >= 11;
      const targetColor = getHighestColor(state.chaser, state.runner);
      const suit = targetColor === "RED" ? state.chaser.suitRed : state.chaser.suitBlack;

      if (targetColor === "RED") state.chaser.red = Math.max(1, state.chaser.red - 1);
      else state.chaser.black = Math.max(1, state.chaser.black - 1);

      resultDesc = `JOKER回避！<strong>追い</strong>の ${suit} を <strong>-1</strong> 後退させた！`;

      if (hasEndgameBonus) {
        const boostColor = getLowestColor(state.runner);
        const boostSuit = boostColor === "RED" ? state.runner.suitRed : state.runner.suitBlack;
        if (boostColor === "RED") state.runner.red++;
        else state.runner.black++;
        resultDesc += `<br>🔥 終盤JOKER強化発動！<strong>逃げ</strong>の ${boostSuit} も <strong>+1</strong> 前進！`;
      }
    }
  }

  state.lastResultText = resultDesc;
  updateBoardUI();
  addLog(`T${state.turn}: 追い[${cCard}] vs 逃げ[${rCard}] → ${resultDesc.replace(/<[^>]*>/g, "")}`);

  if (state.chaser.red >= 14 || state.chaser.black >= 14) {
    state.winner = "CHASER";
    state.phase = "RESULT";
    renderPhase();
    return;
  }
  if (state.runner.red >= 14 || state.runner.black >= 14) {
    state.winner = "RUNNER";
    state.phase = "RESULT";
    renderPhase();
    return;
  }

  const container = document.getElementById("phase-container");
  container.innerHTML = `
    <div class="reveal-box">
      <div class="reveal-cards">
        <div class="reveal-slot">
          <span style="font-size:0.8rem; color:#fca5a5; font-weight:bold;">追い</span>
          <div class="revealed-card-pill">${cDisplay}</div>
        </div>
        <div class="vs-badge">VS</div>
        <div class="reveal-slot">
          <span style="font-size:0.8rem; color:#93c5fd; font-weight:bold;">逃げ</span>
          <div class="revealed-card-pill">${rDisplay}</div>
        </div>
      </div>
      <div class="result-banner">${resultDesc}</div>
      <div style="margin-top: 16px;">
        <button type="button" id="primary-action-btn" class="btn-primary" style="max-width: 280px;">
          次のターンへ
        </button>
      </div>
    </div>
  `;

  document.getElementById("primary-action-btn").addEventListener("click", () => {
    state.turn++;
    beginTurn();
  });
}

function decideCpuCard(self, opp, isChaser) {
  const cards = ["RED", "BLACK", "JOKER"];
  if (state.cpuLevel === "EASY") {
    return cards[Math.floor(Math.random() * 3)];
  }

  let weights = { RED: 35, BLACK: 35, JOKER: 30 };

  if (self.red > self.black) weights.RED += 15;
  if (self.black > self.red) weights.BLACK += 15;

  const oppMax = Math.max(opp.red, opp.black);
  if (oppMax >= 12) {
    weights.JOKER += isChaser ? 20 : 35;
  }

  const selfMax = Math.max(self.red, self.black);
  if (selfMax === 13) {
    weights.JOKER = 10;
    if (self.red === 13) weights.RED += 40;
    if (self.black === 13) weights.BLACK += 40;
  }

  if (state.cpuLevel === "HARD") {
    if (self.red < self.black) weights.RED += 10;
    if (self.black < self.red) weights.BLACK += 10;
  }

  const total = weights.RED + weights.BLACK + weights.JOKER;
  const r = Math.random() * total;
  if (r < weights.RED) return "RED";
  if (r < weights.RED + weights.BLACK) return "BLACK";
  return "JOKER";
}

function addLog(text) {
  const logBox = document.getElementById("battle-log");
  const entry = document.createElement("div");
  entry.className = "log-entry";
  entry.textContent = text;
  logBox.prepend(entry);
}
