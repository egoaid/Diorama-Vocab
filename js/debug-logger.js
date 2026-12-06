// デバッグロガー
window.DebugLogger = {
  logs: [],
  maxLogs: 500,

  init() {
    window.addEventListener("error", (event) => {
      this.log("ERROR", `Uncaught Error: ${event.message}`, {
        filename: event.filename,
        lineno: event.lineno
      });
    });

    window.addEventListener("unhandledrejection", (event) => {
      this.log("ERROR", `Unhandled Promise Rejection: ${String(event.reason)}`);
    });

    this.log("INFO", "DebugLogger initialized", {
      version: window.APP_META?.version,
      protocol: window.location.protocol,
      speechSynthesisSupported: "speechSynthesis" in window
    });
  },

  log(level, message, detail = null) {
    const entry = {
      timestamp: new Date().toISOString(),
      level,
      message,
      detail
    };
    this.logs.push(entry);
    if (this.logs.length > this.maxLogs) this.logs.shift();

    const method = level === "ERROR" ? "error" : level === "WARN" ? "warn" : "log";
    console[method](`[${entry.timestamp}] [${level}] ${message}`, detail || "");

    this.renderEntry(entry);
    this.updateSummary();
  },

  renderEntry(entry) {
    const outputEl = document.getElementById("debug-log-output");
    if (!outputEl) return;
    const line = document.createElement("div");
    line.className = `log-line log-${entry.level}`;
    const timeStr = entry.timestamp.split("T")[1].replace("Z", "");
    const detailStr = entry.detail ? ` | ${JSON.stringify(entry.detail)}` : "";
    line.textContent = `[${timeStr}] [${entry.level}] ${entry.message}${detailStr}`;
    outputEl.appendChild(line);
    outputEl.scrollTop = outputEl.scrollHeight;
  },

  updateSummary() {
    const summaryEl = document.getElementById("debug-summary");
    const dotEl = document.getElementById("debug-status-dot");
    if (!summaryEl || !dotEl) return;
    const errCount = this.logs.filter((l) => l.level === "ERROR").length;
    summaryEl.textContent = `総ログ: ${this.logs.length}件 / エラー: ${errCount}件`;
    dotEl.classList.toggle("error", errCount > 0);
  },

  clear() {
    this.logs = [];
    const outputEl = document.getElementById("debug-log-output");
    if (outputEl) outputEl.innerHTML = "";
    this.log("INFO", "ログをクリアしました");
  },

  exportText() {
    const header = [
      `=== Diorama Vocab Debug Report (v${window.APP_META?.version}) ===`,
      `Exported At: ${new Date().toISOString()}`,
      `URL: ${window.location.href}`,
      `UserAgent: ${navigator.userAgent}`,
      `State: ${JSON.stringify(window.appState || {})}`,
      "=======================================================",
      ""
    ].join("\n");
    const body = this.logs
      .map((l) => `${l.timestamp} [${l.level}] ${l.message}${l.detail ? " " + JSON.stringify(l.detail) : ""}`)
      .join("\n");
    return header + body;
  },

  downloadFile() {
    try {
      const content = this.exportText();
      const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      const stamp = new Date().toISOString().replace(/[:.]/g, "-");
      a.href = url;
      a.download = `diorama-vocab-v${window.APP_META?.version}-debug-${stamp}.log`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      this.log("INFO", "デバッグログファイルを書き出しました", { filename: a.download });
    } catch (err) {
      this.log("ERROR", "ログファイルの書き出しに失敗しました", { error: err.message });
    }
  }
};
