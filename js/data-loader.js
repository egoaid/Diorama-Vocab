// JSONデータローダー（data/pairs.json, data/situations.json, data/scenes.json）
window.DataLoader = {
  async loadAll() {
    try {
      const [pairsRes, situationsRes, scenesRes] = await Promise.all([
        fetch("./data/pairs.json"),
        fetch("./data/situations.json"),
        fetch("./data/scenes.json")
      ]);

      if (!pairsRes.ok || !situationsRes.ok || !scenesRes.ok) {
        throw new Error(`JSON HTTP Error: ${pairsRes.status}/${situationsRes.status}/${scenesRes.status}`);
      }

      const [pairs, situations, scenes] = await Promise.all([
        pairsRes.json(),
        situationsRes.json(),
        scenesRes.json()
      ]);

      window.PAIRS = pairs;
      window.SITUATIONS = situations;
      window.PRESET_SCENES = scenes;

      window.DebugLogger?.log("INFO", "JSONデータの読み込みに成功しました", {
        pairsLoaded: pairs.length,
        situationsLoaded: situations.length,
        scenesLoaded: Object.keys(scenes).length
      });
      return true;
    } catch (err) {
      window.DebugLogger?.log("ERROR", `JSONデータ読み込み失敗: ${err.message}`);
      return false;
    }
  },

  // 任意のペア×状況が未定義でも、最も近い代表シーンを自動検索・適応させるフォールバック機構
  resolveScene(pairId, situationId) {
    const exactKey = `${pairId}__${situationId}`;
    if (window.PRESET_SCENES[exactKey]) {
      return { scene: window.PRESET_SCENES[exactKey], isFallback: false, sourceKey: exactKey };
    }

    // 1. 同じ状況カードを持つ別ペアの代表シーンを優先検索
    const sameSitKey = Object.keys(window.PRESET_SCENES).find((k) => k.endsWith(`__${situationId}`));
    if (sameSitKey) {
      return { scene: window.PRESET_SCENES[sameSitKey], isFallback: true, sourceKey: sameSitKey };
    }

    // 2. 同じ関係性ペアの代表シーンを検索
    const samePairKey = Object.keys(window.PRESET_SCENES).find((k) => k.startsWith(`${pairId}__`));
    if (samePairKey) {
      return { scene: window.PRESET_SCENES[samePairKey], isFallback: true, sourceKey: samePairKey };
    }

    const firstKey = Object.keys(window.PRESET_SCENES)[0];
    return { scene: window.PRESET_SCENES[firstKey], isFallback: true, sourceKey: firstKey };
  }
};
