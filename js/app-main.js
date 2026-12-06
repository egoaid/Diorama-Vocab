// メインコントローラー
const state = {
  pairCategory: "すべて",
  sitCategory: "すべて",
  pairId: "teacher_student",
  situationId: "forgot_task",
  comparePairId: "politician_voter",
  currentScene: null
};
window.appState = state;

async function initApp() {
  window.DebugLogger.init();
  window.VersionManager.init();

  const loaded = await window.DataLoader.loadAll();
  if (!loaded || !window.PAIRS || !window.SITUATIONS || !window.PRESET_SCENES) {
    window.DebugLogger.log("ERROR", "JSONデータの初期化に失敗しました。ローカルサーバー経由で開いているか確認してください。");
    return;
  }

  try {
    window.UIRenderer.renderSelectors(state);
    bindAllEvents();
    loadCurrentScene();
    window.DebugLogger.log("INFO", "アプリケーション初期化完了");
  } catch (err) {
    window.DebugLogger.log("ERROR", `初期化エラー: ${err.message}`, { stack: err.stack });
  }
}

function loadCurrentScene() {
  const resolved = window.DataLoader.resolveScene(state.pairId, state.situationId);
  if (!resolved || !resolved.scene) {
    window.DebugLogger.log("ERROR", `シーン解決失敗: ${state.pairId}__${state.situationId}`);
    return;
  }
  state.currentScene = resolved.scene;
  const pair = window.PAIRS.find((p) => p.id === state.pairId);
  window.UIRenderer.renderScene(state, resolved, (layerKey) => {
    window.DebugLogger.log("EVENT", "単一レイヤー再生", { layer: layerKey });
    window.AudioCore.stop();
    window.AudioCore.speakSequence([layerKey], pair, state.currentScene);
  });
  window.UIRenderer.renderComparison(state);
  window.DebugLogger.log("INFO", `シーン描画完了: ${state.pairId}__${state.situationId}`, {
    isFallback: resolved.isFallback,
    sourceKey: resolved.sourceKey
  });
}

function bindAllEvents() {
  // カテゴリタブ切替
  document.getElementById("pair-category-tabs").addEventListener("click", (e) => {
    const chip = e.target.closest("[data-pair-cat]");
    if (!chip) return;
    state.pairCategory = chip.dataset.pairCat;
    window.UIRenderer.renderSelectors(state);
  });

  document.getElementById("situation-category-tabs").addEventListener("click", (e) => {
    const chip = e.target.closest("[data-sit-cat]");
    if (!chip) return;
    state.sitCategory = chip.dataset.sitCat;
    window.UIRenderer.renderSelectors(state);
  });

  // 関係性ペア選択（該当ペアの専用シーンが別状況にある場合は自動ジャンプして即体験可能に）
  document.getElementById("pair-list").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-pair]");
    if (!btn) return;
    window.AudioCore.stop();
    state.pairId = btn.dataset.pair;

    const exactExists = Boolean(window.PRESET_SCENES[`${state.pairId}__${state.situationId}`]);
    if (!exactExists) {
      const bestMatchKey = Object.keys(window.PRESET_SCENES).find((k) => k.startsWith(`${state.pairId}__`));
      if (bestMatchKey) {
        state.situationId = bestMatchKey.split("__")[1];
      }
    }

    window.DebugLogger.log("EVENT", "関係性ペア変更", { pairId: state.pairId, situationId: state.situationId });
    window.UIRenderer.renderSelectors(state);
    loadCurrentScene();
  });

  // 状況カード選択（該当状況の専用シーンが別ペアにある場合は自動ジャンプして即体験可能に）
  document.getElementById("situation-list").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-sit]");
    if (!btn) return;
    window.AudioCore.stop();
    state.situationId = btn.dataset.sit;

    const exactExists = Boolean(window.PRESET_SCENES[`${state.pairId}__${state.situationId}`]);
    if (!exactExists) {
      const bestMatchKey = Object.keys(window.PRESET_SCENES).find((k) => k.endsWith(`__${state.situationId}`));
      if (bestMatchKey) {
        state.pairId = bestMatchKey.split("__")[0];
      }
    }

    window.DebugLogger.log("EVENT", "状況カード変更", { pairId: state.pairId, situationId: state.situationId });
    window.UIRenderer.renderSelectors(state);
    loadCurrentScene();
  });

  document.getElementById("compare-select").addEventListener("change", (e) => {
    state.comparePairId = e.target.value;
    window.DebugLogger.log("EVENT", "比較対象変更", { comparePairId: state.comparePairId });
    window.UIRenderer.renderComparison(state);
  });

  document.getElementById("btn-play-all").addEventListener("click", () => {
    window.AudioCore.stop();
    const enabled = Array.from(document.querySelectorAll(".layer-filter:checked")).map((cb) => cb.value);
    const pair = window.PAIRS.find((p) => p.id === state.pairId);
    window.AudioCore.speakSequence(enabled, pair, state.currentScene);
  });

  document.getElementById("btn-stop").addEventListener("click", () => {
    window.AudioCore.stop();
  });

  document.querySelectorAll(".layer-filter").forEach((cb) => {
    cb.addEventListener("change", () => window.UIRenderer.applyLayerVisibility());
  });

  document.getElementById("btn-reload-update")?.addEventListener("click", () => {
    window.VersionManager.applyUpdateAndReload();
  });
  document.getElementById("btn-dismiss-update")?.addEventListener("click", () => {
    document.getElementById("update-banner").classList.add("hidden");
  });
  document.getElementById("btn-check-update")?.addEventListener("click", () => {
    window.VersionManager.checkServerVersion();
  });

  document.getElementById("toggle-api-mode").addEventListener("change", (e) => {
    document.getElementById("api-bar").classList.toggle("hidden", !e.target.checked);
  });
  document.getElementById("btn-generate-live").addEventListener("click", generateWithOpenAI);

  const toggleDebugDrawer = () => {
    const panel = document.getElementById("debug-panel");
    panel.classList.toggle("expanded");
    document.body.classList.toggle("debug-expanded", panel.classList.contains("expanded"));
  };
  document.getElementById("btn-toggle-debug").addEventListener("click", toggleDebugDrawer);
  document.getElementById("btn-minimize-debug").addEventListener("click", toggleDebugDrawer);
  document.getElementById("btn-download-log").addEventListener("click", () => window.DebugLogger.downloadFile());
  document.getElementById("btn-copy-log").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(window.DebugLogger.exportText());
      window.DebugLogger.log("INFO", "ログをクリップボードにコピーしました");
    } catch (err) {
      window.DebugLogger.log("WARN", "コピー失敗（書き出しボタンを使用してください）");
    }
  });
  document.getElementById("btn-clear-log").addEventListener("click", () => window.DebugLogger.clear());
  document.getElementById("btn-run-selftest").addEventListener("click", () => {
    window.DebugLogger.log("INFO", "動作診断テスト: 正常", {
      pairs: window.PAIRS.length,
      situations: window.SITUATIONS.length,
      scenes: Object.keys(window.PRESET_SCENES).length
    });
  });
}

async function generateWithOpenAI() {
  const apiKey = document.getElementById("api-key-input").value.trim();
  const statusEl = document.getElementById("api-status");
  if (!apiKey) {
    statusEl.textContent = "APIキーを入力してください";
    return;
  }

  const pair = window.PAIRS.find((p) => p.id === state.pairId);
  const sit = window.SITUATIONS.find((s) => s.id === state.situationId);
  const level = document.getElementById("target-level").value;

  statusEl.textContent = "4層シーンを生成中...";
  window.DebugLogger.log("INFO", "OpenAI APIリクエスト送信", { pair: pair.id, situation: sit.id, level });

  const systemPrompt = `あなたは英語の語用論（Pragmatics）とレジスター（使用域）の専門家です。
人物A・人物Bの関係性と状況に基づき、JSONのみを出力してください。
- speaker_a / speaker_b: 関係性と専門分野に合った自然な口語・現場表現
- inner_voice: 本音・愚痴・焦りを表す超カジュアル表現や感情語
- narration: 第三者の客観描写（英検やニュース記事に出る硬めの文章語・専門語を意図的に使用）
- vocabulary_notes: 各層の重要語句3〜5個（registerは spoken_polite / spoken_casual / inner_thought / written_formal のいずれか）`;

  const userPrompt = `学習レベル: ${level}
人物A: ${pair.a.name} / 人物B: ${pair.b.name} / 関係性: ${pair.label}（${pair.sub}） / 状況: ${sit.title}（${sit.desc}）
出力JSON形式:
{
  "speaker_a": { "speaker_name": "${pair.a.name}", "en": "", "ja": "" },
  "speaker_b": { "speaker_name": "${pair.b.name}", "en": "", "ja": "" },
  "inner_voice": { "speaker_name": "${pair.b.name}の本音", "en": "", "ja": "" },
  "narration": { "en": "", "ja": "" },
  "vocabulary_notes": [
    { "term": "", "layer": "speaker_a", "register": "spoken_polite", "meaning_ja": "", "who_uses": "", "caution": "" }
  ]
}`;

  try {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt }
        ]
      })
    });
    if (!res.ok) throw new Error(`API Error: ${res.status}`);
    const data = await res.json();
    const generated = JSON.parse(data.choices[0].message.content);
    state.currentScene = generated;
    window.UIRenderer.renderScene(state, { scene: generated, isFallback: false, sourceKey: "live_ai" }, (layerKey) => {
      window.AudioCore.stop();
      window.AudioCore.speakSequence([layerKey], pair, state.currentScene);
    });
    statusEl.textContent = "生成完了！";
  } catch (err) {
    statusEl.textContent = `エラー: ${err.message}`;
    window.DebugLogger.log("ERROR", `OpenAI API生成エラー: ${err.message}`);
  }
}

document.addEventListener("DOMContentLoaded", initApp);
