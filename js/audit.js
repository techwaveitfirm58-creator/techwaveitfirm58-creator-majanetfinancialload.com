/* ============================================================
   audit.js — login & activity audit log (Administrator only)
   ============================================================ */

const AuditView = (() => {
  function render() {
    const root = document.getElementById("viewRoot");
    root.innerHTML = `
      <div class="ledger-rule"></div>
      <div class="panel">
        <div class="panel-head">
          <div>
            <h2>Login &amp; Audit Log</h2>
            <div class="desc">Every sign-in attempt and key action, newest first.</div>
          </div>
          <div class="row-actions">
            <button class="btn btn-outline btn-sm" onclick="AuditView.exportExcel()">⬇ Excel</button>
            <button class="btn btn-outline btn-sm" onclick="AuditView.exportCsv()">⬇ CSV</button>
            <a href="print-list.html?type=audit" target="_blank" class="btn btn-outline btn-sm">🖨 Print List</a>
            <button class="btn btn-danger btn-sm" onclick="AuditView.clearAll()">🗑 Clear All</button>
          </div>
        </div>

        <div class="filters-row">
          <input type="text" id="auditSearch" class="search-input" placeholder="Search by user or action…" />
          <select id="auditFilter">
            <option value="">All Events</option>
            <option value="Login">Logins</option>
            <option value="Logout">Logouts</option>
            <option value="user">User Management</option>
            <option value="application">Applications</option>
          </select>
          <select id="outcomeFilter">
            <option value="">Any Outcome</option>
            <option value="success">Success</option>
            <option value="failed">Failed</option>
          </select>
        </div>

        <div id="auditTableHolder"></div>
      </div>
    `;
    ["auditSearch", "auditFilter", "outcomeFilter"].forEach((id) =>
      document.getElementById(id).addEventListener("input", renderTable)
    );
    renderTable();
  }

  function matches(entry, q, filter, outcome) {
    const text = `${entry.username} ${entry.action} ${entry.details}`.toLowerCase();
    if (q && !text.includes(q)) return false;
    if (filter === "Login" && entry.action !== "Login") return false;
    if (filter === "Logout" && entry.action !== "Logout") return false;
    if (filter === "user" && !/user/i.test(entry.action)) return false;
    if (filter === "application" && !/application|status/i.test(entry.action)) return false;
    if (outcome === "success" && !entry.success) return false;
    if (outcome === "failed" && entry.success) return false;
    return true;
  }

  function renderTable() {
    const q = (document.getElementById("auditSearch")?.value || "").toLowerCase();
    const filter = document.getElementById("auditFilter")?.value || "";
    const outcome = document.getElementById("outcomeFilter")?.value || "";

    const rows = [...DB.all("audit")]
      .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
      .filter((e) => matches(e, q, filter, outcome))
      .slice(0, 400);

    const holder = document.getElementById("auditTableHolder");
    if (!rows.length) {
      holder.innerHTML = `<div class="empty-state"><div class="ic">☰</div><p>No matching audit events.</p></div>`;
      return;
    }

    holder.innerHTML = `
      <div class="table-wrap">
        <table>
          <thead><tr><th>Timestamp</th><th>User</th><th>Action</th><th>Details</th><th>Result</th><th></th></tr></thead>
          <tbody>
            ${rows.map((e) => `
              <tr>
                <td class="mono small">${UI.dateTimeFmt(e.timestamp)}</td>
                <td>${UI.escapeHtml(e.username)}</td>
                <td>${UI.escapeHtml(e.action)}</td>
                <td class="small text-muted">${UI.escapeHtml(e.details)}</td>
                <td>${e.success ? '<span class="pill pill-enabled">Success</span>' : '<span class="pill pill-disabled">Failed</span>'}</td>
                <td><button class="btn btn-ghost btn-sm" onclick="AuditView.remove(${e.id})">Delete</button></td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>`;
  }

  function remove(id) {
    if (!UI.confirmAction("Delete this audit log entry? This cannot be undone.")) return;
    DB.remove("audit", id);
    UI.toast("Log entry deleted.", "info");
    renderTable();
  }

  function clearAll() {
    if (!UI.confirmAction("Delete the ENTIRE login & audit log? This cannot be undone.")) return;
    if (!UI.confirmAction("Are you absolutely sure? This removes all history permanently.")) return;
    localStorage.setItem(DB.KEYS.audit, "[]");
    const user = Auth.currentUser();
    // Log this one action after clearing, so there's a record of who cleared it.
    DB.logAudit({ userId: user.id, username: user.username, action: "Clear Audit Log", details: "Cleared the entire audit log" });
    UI.toast("Audit log cleared.", "info");
    renderTable();
  }

  function exportCsv() {
    const rows = [...DB.all("audit")].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    const header = ["Timestamp", "Username", "Action", "Details", "Success"];
    const lines = [header.join(",")];
    rows.forEach((e) => {
      const line = [e.timestamp, e.username, e.action, `"${(e.details || "").replace(/"/g, '""')}"`, e.success].join(",");
      lines.push(line);
    });
    const blob = new Blob([lines.join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `audit-log-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function exportExcel() {
    const rows = [...DB.all("audit")]
      .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
      .map((e) => ({
        Timestamp: UI.dateTimeFmt(e.timestamp),
        Username: e.username,
        Action: e.action,
        Details: e.details || "",
        Result: e.success ? "Success" : "Failed",
      }));
    UI.exportExcel(`audit-log-${new Date().toISOString().slice(0, 10)}.xlsx`, "Audit Log", rows);
  }

  return { render, exportCsv, exportExcel, remove, clearAll };
})();
