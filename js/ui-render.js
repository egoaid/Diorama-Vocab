// UI描画・カテゴリ絞り込み・単語ハイライト・比較ビュー
window.UIRenderer = {
  renderCategoryTabs(state) {
    const pairCatEl = document.getElementById("pair-category-tabs");
    const pairCats = ["すべて", ...new Set(window.PAIRS.map((p) => p.category))];
    pairCatEl.innerHTML = pairCats.map((cat) => `
      <button type="button" class="cat-chip ${state.pairCategory === cat ? "active" : ""}" data-pair-cat="${cat}">${cat}</button>
    `).join("");

    const sitCatEl = document.getElementById("situation-category-tabs");
    const sitCats = ["すべて", ...new Set(window.SITUATIONS.map((s) => s.category))];
    sitCatEl.innerHTML = sitCats.map((cat) => `
      <button type="button" class="cat-chip ${state.sitCategory === cat ? "active" : ""}" data-sit-cat="${cat}">${cat}</button>
    `).join("");
  },

  renderSelectors(state) {
    this.renderCategoryTabs(state);

    const pairListEl = document.getElementById("pair-list");
    const situationListEl = document.getElementById("situation-list");
    const compareSelectEl = document.getElementById("compare-select");

    const filteredPairs = state.pairCategory === "すべて"
      ? window.PAIRS
      : window.PAIRS.filter((p) => p.category === state.pairCategory);

    pairListEl.innerHTML = filteredPairs.map((p) => `
      <button type="button" class="select-card ${p.id === state.pairId ? "active" : ""}" data-pair="${p.id}">
        <div class="card-title">
          <span>${p.a.avatar}${p.b.avatar} ${p.label}</span>
          <span class="card-cat-badge">${p.category}</span>
        </div>
        <div class="card-sub">${p.sub}</div>
      </button>
    `).join("");

    const filteredSits = state.sitCategory === "すべて"
      ? window.SITUATIONS
      : window.SITUATIONS.filter((s) => s.category === state.sitCategory);

    situationListEl.innerHTML = filteredSits.map((s) => `
      <button type="button" class="select-card ${s.id === state.situationId ? "active" : ""}" data-sit="${s.id}">
        <div class="card-title">
          <span>🃏 ${s.title}</span>
          <span class="card-cat-badge">${s.category}</span>
        </div>
        <div class="card-sub">${s.desc}</div>
      </button>
    `).join("");

    if (!window.PAIRS.some((p) => p.id === state.comparePairId && p.id !== state.pairId)) {
      const firstOther = window.PAIRS.find((p) => p.id !== state.pairId);
      if (firstOther) state.comparePairId = firstOther.id;
    }

    compareSelectEl.innerHTML = window.PAIRS
      .filter((p) => p.id !== state.pairId)
      .map((p) => `<option value="${p.id}" ${p.id === state.comparePairId ? "selected" : ""}>[${p.category}] ${p.label}</option>`)
      .join("");
  },

  renderScene(state, resolved, onPlaySingle) {
    const { scene, isFallback, sourceKey } = resolved;
    const pair = window.PAIRS.find((p) => p.id === state.pairId);
    const sit = window.SITUATIONS.find((s) => s.id === state.situationId);

    const noticeEl = document.getElementById("fallback-notice");
    if (isFallback) {
      noticeEl.classList.remove("hidden");
      document.getElementById("fallback-notice-text").textContent =
        `※「${pair.label} × ${sit.title}」は代表シナリオ（${sourceKey}）を引用表示中です（Live AIで専用生成も可）。`;
    } else {
      noticeEl.classList.add("hidden");
    }

    document.getElementById("scene-badge").textContent = `${pair.a.avatar}${pair.b.avatar} ${pair.label}`;
    document.getElementById("situation-badge").textContent = `状況：${sit.title}`;

    document.getElementById("avatar-a").textContent = pair.a.avatar;
    document.getElementById("label-a").textContent = `${scene.speaker_a.speaker_name} (A)`;
    document.getElementById("bubble-a").textContent = scene.speaker_a.en;

    document.getElementById("avatar-b").textContent = pair.b.avatar;
    document.getElementById("label-b").textContent = `${scene.speaker_b.speaker_name} (B)`;
    document.getElementById("bubble-b").textContent = scene.speaker_b.en;
    document.getElementById("bubble-inner").textContent = `💭 (${scene.inner_voice.en})`;

    document.getElementById("narrator-text-en").textContent = scene.narration.en;
    document.getElementById("narrator-text-ja").textContent = scene.narration.ja;

    const layers = [
      { key: "speaker_a", role: `① 発話A（${scene.speaker_a.speaker_name}）`, en: scene.speaker_a.en, ja: scene.speaker_a.ja },
      { key: "speaker_b", role: `② 返答B（${scene.speaker_b.speaker_name}）`, en: scene.speaker_b.en, ja: scene.speaker_b.ja },
      { key: "inner_voice", role: `③ 心の声（${scene.inner_voice.speaker_name}）`, en: scene.inner_voice.en, ja: scene.inner_voice.ja },
      { key: "narration", role: "④ ナレーター（客観描写・文章語）", en: scene.narration.en, ja: scene.narration.ja }
    ];

    const layersContainerEl = document.getElementById("layers-container");
    layersContainerEl.innerHTML = layers.map((l) => `
      <div class="layer-card" id="card-${l.key}" data-layer="${l.key}">
        <div class="layer-card-header">
          <span class="layer-role">${l.role}</span>
          <button type="button" class="btn-mini-play" data-speak-layer="${l.key}">🔊 再生</button>
        </div>
        <div class="layer-en">${this.highlightTerms(l.en, scene.vocabulary_notes, l.key)}</div>
        <div class="layer-ja">${l.ja}</div>
      </div>
    `).join("");

    layersContainerEl.querySelectorAll("[data-speak-layer]").forEach((btn) => {
      btn.addEventListener("click", () => onPlaySingle(btn.dataset.speakLayer));
    });

    const registerLabels = {
      spoken_polite: "丁寧口語",
      spoken_casual: "日常口語",
      inner_thought: "本音・スラング",
      written_formal: "文章語・専門語"
    };

    document.getElementById("vocab-list").innerHTML = (scene.vocabulary_notes || []).map((v) => `
      <div class="vocab-card">
        <div class="vocab-top">
          <span class="vocab-term">${v.term}</span>
          <span class="tag tag-${v.register}">${registerLabels[v.register] || v.register}</span>
        </div>
        <div class="vocab-meaning">${v.meaning_ja}</div>
        <div class="vocab-meta"><strong>誰が使う？：</strong>${v.who_uses}</div>
        <div class="vocab-caution">💡 ${v.caution}</div>
      </div>
    `).join("");

    this.applyLayerVisibility();
  },

  highlightTerms(sentence, notes, layerKey) {
    let result = sentence;
    const layerNotes = (notes || []).filter((n) => n.layer === layerKey);
    layerNotes.forEach((n) => {
      const primaryWord = n.term.split("/")[0].split("(")[0].trim().replace(/someone's|someone|~ing|~/g, "").trim();
      if (primaryWord.length >= 3) {
        const escaped = primaryWord.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const regex = new RegExp(`(${escaped}\\w*)`, "i");
        result = result.replace(regex, `<span class="hl-word">$1</span>`);
      }
    });
    return result;
  },

  renderComparison(state) {
    const currentPair = window.PAIRS.find((p) => p.id === state.pairId);
    const targetPair = window.PAIRS.find((p) => p.id === state.comparePairId);
    const targetResolved = window.DataLoader.resolveScene(state.comparePairId, state.situationId);
    const targetScene = targetResolved.scene;
    const currentScene = state.currentScene;
    const shiftListEl = document.getElementById("shift-list");

    if (!targetScene || !currentScene) {
      shiftListEl.innerHTML = "";
      return;
    }

    shiftListEl.innerHTML = `
      <div class="shift-item">
        <div class="shift-pair">発話Aの変化（${currentPair.label} → ${targetPair.label}）</div>
        <div>現在：<em>"${currentScene.speaker_a.en}"</em></div>
        <div style="margin-top:4px; color:#2d5a4c;">比較：<strong>"${targetScene.speaker_a.en}"</strong></div>
      </div>
      <div class="shift-item">
        <div class="shift-pair">返答Bの変化（${currentPair.label} → ${targetPair.label}）</div>
        <div>現在：<em>"${currentScene.speaker_b.en}"</em></div>
        <div style="margin-top:4px; color:#2d5a4c;">比較：<strong>"${targetScene.speaker_b.en}"</strong></div>
      </div>
      <div class="shift-item">
        <div class="shift-pair">ナレーション（文章語・専門語）の変化</div>
        <div>現在：<em>"${currentScene.narration.en}"</em></div>
        <div style="margin-top:4px; color:#2d5a4c;">比較：<strong>"${targetScene.narration.en}"</strong></div>
      </div>
    `;
  },

  applyLayerVisibility() {
    const enabled = new Set(
      Array.from(document.querySelectorAll(".layer-filter:checked")).map((cb) => cb.value)
    );
    document.getElementById("bubble-a").style.visibility = enabled.has("speaker_a") ? "visible" : "hidden";
    document.getElementById("bubble-b").style.visibility = enabled.has("speaker_b") ? "visible" : "hidden";
    document.getElementById("bubble-inner").style.visibility = enabled.has("inner_voice") ? "visible" : "hidden";
    document.getElementById("narrator-bar").style.display = enabled.has("narration") ? "block" : "none";

    document.querySelectorAll(".layer-card").forEach((card) => {
      card.style.display = enabled.has(card.dataset.layer) ? "flex" : "none";
    });
  }
};
