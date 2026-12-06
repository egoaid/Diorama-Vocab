// 音声合成エンジン
window.AudioCore = {
  isPlaying: false,

  stop() {
    this.isPlaying = false;
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    this.clearHighlights();
  },

  clearHighlights() {
    document.querySelectorAll(".layer-card").forEach((c) => c.classList.remove("active-playing"));
    document.getElementById("doll-a")?.classList.remove("speaking");
    document.getElementById("doll-b")?.classList.remove("speaking");
  },

  getUtteranceConfig(layerKey, pair, scene) {
    if (layerKey === "speaker_a") {
      return { text: scene.speaker_a.en, pitch: pair.a.pitch, rate: pair.a.rate, doll: "doll-a" };
    }
    if (layerKey === "speaker_b") {
      return { text: scene.speaker_b.en, pitch: pair.b.pitch, rate: pair.b.rate, doll: "doll-b" };
    }
    if (layerKey === "inner_voice") {
      return { text: scene.inner_voice.en, pitch: pair.b.pitch + 0.08, rate: 1.06, doll: "doll-b" };
    }
    return { text: scene.narration.en, pitch: 0.88, rate: 0.92, doll: null };
  },

  speakSequence(queue, pair, scene) {
    const hasSpeech = "speechSynthesis" in window;
    if (!hasSpeech) {
      window.DebugLogger?.log("WARN", "Web Speech API 非対応のためハイライトのみ進行します");
    } else {
      const voices = window.speechSynthesis.getVoices();
      window.DebugLogger?.log("INFO", "音声再生シーケンス開始", { queue, availableVoices: voices.length });
    }

    this.isPlaying = true;
    let index = 0;

    const next = () => {
      if (!this.isPlaying || index >= queue.length) {
        this.clearHighlights();
        this.isPlaying = false;
        window.DebugLogger?.log("INFO", "音声再生シーケンス完了");
        return;
      }

      const layerKey = queue[index];
      const cfg = this.getUtteranceConfig(layerKey, pair, scene);

      this.clearHighlights();
      document.getElementById(`card-${layerKey}`)?.classList.add("active-playing");
      if (cfg.doll) document.getElementById(cfg.doll)?.classList.add("speaking");

      if (!hasSpeech) {
        setTimeout(() => {
          index++;
          next();
        }, 1500);
        return;
      }

      const utter = new SpeechSynthesisUtterance(cfg.text);
      utter.lang = "en-US";
      utter.pitch = cfg.pitch;
      utter.rate = cfg.rate;

      let advanced = false;
      const fallbackMs = Math.max(2500, cfg.text.length * 75);
      const timer = setTimeout(() => {
        if (!advanced) {
          advanced = true;
          window.DebugLogger?.log("WARN", `音声イベントタイムアウトのため次へ進行 (${layerKey})`);
          index++;
          next();
        }
      }, fallbackMs);

      utter.onstart = () => {
        window.DebugLogger?.log("INFO", `発話開始: ${layerKey}`, { text: cfg.text });
      };

      utter.onend = () => {
        if (advanced) return;
        advanced = true;
        clearTimeout(timer);
        index++;
        setTimeout(next, 280);
      };

      utter.onerror = (e) => {
        if (advanced) return;
        advanced = true;
        clearTimeout(timer);
        window.DebugLogger?.log("ERROR", `音声合成エラー (${layerKey}): ${e.error || "unknown"}`);
        index++;
        next();
      };

      window.speechSynthesis.speak(utter);
    };

    next();
  }
};
