/* ============================================================
   backup.js — export / import all data as a JSON file
   Necessary because this app stores everything in the browser's
   localStorage: data does not sync between devices or browsers,
   and clearing browser data will erase it. Regular backups are
   the way to keep records safe when hosting on static hosting
   such as GitHub Pages.
   ============================================================ */

const Backup = (() => {
  function render() {
    const root = document.getElementById("viewRoot");
    const counts = {
      Users: DB.all("users").length,
      Clients: DB.all("clients").length,
      Applications: DB.all("loans").length,
      Collateral: DB.all("collateral").length,
      Payments: DB.all("payments").length,
      Messages: DB.all("messages").length,
      "Payroll Entries": DB.all("payroll").length,
      "Budget Entries": DB.all("budget").length,
      "Audit Entries": DB.all("audit").length,
    };

    root.innerHTML = `
      <div class="ledger-rule"></div>
      <div class="panel">
        <div class="panel-head">
          <div>
            <h2>Backup &amp; Restore</h2>
            <div class="desc">All data lives only in this browser. Export a backup regularly, especially before clearing browser data or switching devices.</div>
          </div>
        </div>

        <div class="stat-grid">
          ${Object.entries(counts).map(([k, v]) => `
            <div class="stat-card"><div class="lbl">${k}</div><div class="val">${v}</div></div>
          `).join("")}
        </div>

        <fieldset>
          <legend>Export</legend>
          <p>Download every record — users, clients, applications, collateral, settings, and the audit log — as a single JSON file.</p>
          <button class="btn btn-primary" id="exportBtn">⬇ Download Backup (.json)</button>
        </fieldset>

        <fieldset>
          <legend>Restore</legend>
          <p class="text-danger">Restoring replaces <b>all</b> data currently in this browser. This cannot be undone — export a backup first if unsure.</p>
          <input type="file" id="restoreInput" accept="application/json" />
          <button class="btn btn-danger" id="restoreBtn" style="margin-top:10px;">Restore from File</button>
        </fieldset>
      </div>
    `;

    document.getElementById("exportBtn").addEventListener("click", exportData);
    document.getElementById("restoreBtn").addEventListener("click", restoreData);
  }

  function exportData() {
    const payload = {
      exportedAt: new Date().toISOString(),
      users: DB.all("users"),
      clients: DB.all("clients"),
      loans: DB.all("loans"),
      collateral: DB.all("collateral"),
      payments: DB.all("payments"),
      messages: DB.all("messages"),
      payroll: DB.all("payroll"),
      budget: DB.all("budget"),
      audit: DB.all("audit"),
      settings: DB.getSettings(),
      counters: JSON.parse(localStorage.getItem(DB.KEYS.counters) || "{}"),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `mjflbc-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);

    const user = Auth.currentUser();
    DB.logAudit({ userId: user.id, username: user.username, action: "Export Backup", details: "Downloaded full data backup" });
    UI.toast("Backup downloaded.", "success");
  }

  function restoreData() {
    const file = document.getElementById("restoreInput").files[0];
    if (!file) {
      UI.toast("Choose a backup file first.", "error");
      return;
    }
    if (!UI.confirmAction("This will replace all current data with the contents of this file. Continue?")) return;

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(reader.result);
        localStorage.setItem(DB.KEYS.users, JSON.stringify(data.users || []));
        localStorage.setItem(DB.KEYS.clients, JSON.stringify(data.clients || []));
        localStorage.setItem(DB.KEYS.loans, JSON.stringify(data.loans || []));
        localStorage.setItem(DB.KEYS.collateral, JSON.stringify(data.collateral || []));
        localStorage.setItem(DB.KEYS.payments, JSON.stringify(data.payments || []));
        localStorage.setItem(DB.KEYS.messages, JSON.stringify(data.messages || []));
        localStorage.setItem(DB.KEYS.payroll, JSON.stringify(data.payroll || []));
        localStorage.setItem(DB.KEYS.budget, JSON.stringify(data.budget || []));
        localStorage.setItem(DB.KEYS.audit, JSON.stringify(data.audit || []));
        if (data.settings) localStorage.setItem(DB.KEYS.settings, JSON.stringify(data.settings));
        if (data.counters) localStorage.setItem(DB.KEYS.counters, JSON.stringify(data.counters));

        UI.toast("Data restored. Reloading…", "success");
        setTimeout(() => window.location.reload(), 1200);
      } catch (err) {
        UI.toast("That file could not be read as a valid backup.", "error");
      }
    };
    reader.readAsText(file);
  }

  return { render };
})();
