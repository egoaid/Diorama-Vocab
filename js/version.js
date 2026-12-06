// バージョン情報＆サーバー比較・PWAアップデート制御
window.APP_META = {
  name: "Diorama Vocab",
  version: "0.4.0-beta.1",
  buildDate: "2026-12-06",
  copyright: "@egoaid"
};

window.VersionManager = {
  storageKey: "diorama_vocab_client_version",
  latestRemoteVersion: null,

  init() {
    const localVer = window.APP_META.version;
    const prevVer = localStorage.getItem(this.storageKey);

    document.querySelectorAll("[data-app-version]").forEach((el) => {
      el.textContent = `v${localVer}`;
    });

    if (prevVer && prevVer !== localVer) {
      window.DebugLogger?.log("INFO", `アプリが更新されました: v${prevVer} -> v${localVer}`);
    }
    localStorage.setItem(this.storageKey, localVer);

    this.registerServiceWorker();
    this.checkServerVersion();

    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") {
        this.checkServerVersion();
      }
    });
  },

  async checkServerVersion() {
    try {
      const res = await fetch(`./version.json?t=${Date.now()}`, { cache: "no-store" });
      if (!res.ok) return;
      const remote = await res.json();
      if (remote && remote.version && remote.version !== window.APP_META.version) {
        this.latestRemoteVersion = remote.version;
        window.DebugLogger?.log("WARN", "新しいバージョンを検出しました", {
          current: window.APP_META.version,
          server: remote.version
        });
        this.showUpdateBanner(remote.version, remote.notes || "");
      } else {
        window.DebugLogger?.log("INFO", "バージョンチェック完了（最新です）", {
          version: window.APP_META.version
        });
      }
    } catch (err) {
      window.DebugLogger?.log("INFO", "オフラインまたはローカル環境のためサーバーバージョン確認をスキップしました");
    }
  },

  registerServiceWorker() {
    if (!("serviceWorker" in navigator)) return;
    if (window.location.protocol === "file:") return;

    navigator.serviceWorker.register("./service-worker.js").then((reg) => {
      reg.addEventListener("updatefound", () => {
        const newWorker = reg.installing;
        if (!newWorker) return;
        newWorker.addEventListener("statechange", () => {
          if (newWorker.state === "installed" && navigator.serviceWorker.controller) {
            window.DebugLogger?.log("INFO", "Service Worker の新しいキャッシュが準備完了しました");
            this.showUpdateBanner(this.latestRemoteVersion || "最新版", "新しいコンテンツが利用可能です");
          }
        });
      });
    }).catch((err) => {
      window.DebugLogger?.log("WARN", `Service Worker 登録スキップ: ${err.message}`);
    });
  },

  showUpdateBanner(newVersion, notes) {
    const banner = document.getElementById("update-banner");
    const msgEl = document.getElementById("update-banner-text");
    if (!banner || !msgEl) return;
    msgEl.textContent = `新しいバージョン（v${newVersion}）が利用可能です。${notes ? " " + notes : ""}`;
    banner.classList.remove("hidden");
  },

  async applyUpdateAndReload() {
    window.DebugLogger?.log("INFO", "アップデート適用とリロードを実行します");
    try {
      if ("caches" in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      }
      if ("serviceWorker" in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((r) => r.unregister()));
      }
    } catch (e) {}
    window.location.reload(true);
  }
};
