/* ============================================================
   clients.js — client directory (one row per person, with their
   loan history)
   ============================================================ */

const Clients = (() => {
  function render() {
    const root = document.getElementById("viewRoot");
    root.innerHTML = `
      <div class="ledger-rule"></div>
      <div class="panel">
        <div class="panel-head">
          <div>
            <h2>Clients</h2>
            <div class="desc">Everyone who has submitted a loan application.</div>
          </div>
          <div class="row-actions">
            <button class="btn btn-outline btn-sm" onclick="Clients.exportExcel()">⬇ Excel</button>
            <a href="print-list.html?type=clients" target="_blank" class="btn btn-outline btn-sm">🖨 Print List</a>
          </div>
        </div>
        <div class="filters-row">
          <input type="text" id="clientSearch" class="search-input" placeholder="Search clients…" />
        </div>
        <div id="clientTableHolder"></div>
      </div>
    `;
    document.getElementById("clientSearch").addEventListener("input", renderTable);
    renderTable();
  }

  function renderTable() {
    const q = (document.getElementById("clientSearch")?.value || "").toLowerCase();
    const clients = [...DB.all("clients")]
      .filter((c) => !q || c.fullName.toLowerCase().includes(q) || (c.phone || "").includes(q))
      .sort((a, b) => a.fullName.localeCompare(b.fullName));

    const holder = document.getElementById("clientTableHolder");
    if (!clients.length) {
      holder.innerHTML = `<div class="empty-state"><div class="ic">☺</div><p>No clients on file yet.</p></div>`;
      return;
    }

    holder.innerHTML = `
      <div class="table-wrap">
        <table>
          <thead><tr><th>Name</th><th>Gender</th><th>Phone</th><th>ID Type</th><th>Address</th><th>Loans</th><th></th></tr></thead>
          <tbody>
            ${clients.map((c) => {
              const loanCount = DB.all("loans").filter((l) => l.clientId === c.id).length;
              return `<tr>
                <td>
                  <div style="display:flex; align-items:center; gap:8px;">
                    ${UI.avatarHtml(c.fullName, c.photo, 28)}
                    <span>${UI.escapeHtml(c.fullName)}</span>
                  </div>
                </td>
                <td>${UI.escapeHtml(c.gender) || "—"}</td>
                <td>${UI.escapeHtml(c.phone) || "—"}</td>
                <td>${UI.escapeHtml(c.idType) || "—"}</td>
                <td class="small text-muted">${UI.escapeHtml(c.address) || "—"}</td>
                <td>${loanCount}</td>
                <td class="row-actions">
                  <button class="btn btn-ghost btn-sm" onclick="Clients.viewHistory(${c.id})">History</button>
                  <button class="btn btn-ghost btn-sm text-danger" onclick="Clients.remove(${c.id})">Delete</button>
                </td>
              </tr>`;
            }).join("")}
          </tbody>
        </table>
      </div>`;
  }

  function exportExcel() {
    const clients = [...DB.all("clients")].sort((a, b) => a.fullName.localeCompare(b.fullName));
    const rows = clients.map((c) => ({
      Name: c.fullName,
      Gender: c.gender || "",
      Phone: c.phone || "",
      "ID Type": c.idType || "",
      "ID Number": c.idNumber || "",
      "Date of Birth": UI.dateFmt(c.dob),
      "Marital Status": c.maritalStatus || "",
      Address: c.address || "",
      "Loan Count": DB.all("loans").filter((l) => l.clientId === c.id).length,
    }));
    UI.exportExcel(`clients-${new Date().toISOString().slice(0, 10)}.xlsx`, "Clients", rows);
  }

  function viewHistory(clientId) {
    const client = DB.getById("clients", clientId);
    const loans = DB.all("loans").filter((l) => l.clientId === clientId);
    UI.openModal(`
      <div style="display:flex; align-items:center; gap:12px;">
        ${UI.avatarHtml(client.fullName, client.photo, 44)}
        <div>
          <h3 style="margin-bottom:0;">${UI.escapeHtml(client.fullName)}</h3>
          <p class="small" style="margin:0;">${UI.escapeHtml(client.idType) || "—"} ${UI.escapeHtml(client.idNumber) || ""} · ${UI.escapeHtml(client.phone) || "—"}</p>
        </div>
      </div>
      <div class="table-wrap" style="margin-top:14px;">
        <table>
          <thead><tr><th>Reference</th><th>Amount</th><th>Status</th><th>Date</th></tr></thead>
          <tbody>
            ${loans.length ? loans.map((l) => `
              <tr>
                <td class="ref-code">${l.refCode}</td>
                <td>${UI.money(l.amountRequested)}</td>
                <td>${Applications.statusPill(l.status)}</td>
                <td class="small text-muted">${UI.dateFmt(l.createdAt)}</td>
              </tr>`).join("") : `<tr><td colspan="4" class="text-muted small">No loan history.</td></tr>`}
          </tbody>
        </table>
      </div>
      <div class="modal-close-row">
        <button class="btn btn-outline btn-sm" onclick="UI.closeModal()">Close</button>
      </div>
    `);
  }

  function remove(id) {
    const client = DB.getById("clients", id);
    if (!client) return;
    const loanCount = DB.all("loans").filter((l) => l.clientId === id).length;
    const warning = loanCount
      ? ` This client has ${loanCount} loan record(s) on file — those records will be kept but will show "Unknown Client".`
      : "";
    if (!UI.confirmAction(`Delete client "${client.fullName}"? This cannot be undone.${warning}`)) return;
    DB.remove("clients", id);
    const user = Auth.currentUser();
    DB.logAudit({ userId: user.id, username: user.username, action: "Delete Client", details: `Deleted client "${client.fullName}"` });
    UI.toast("Client deleted.", "info");
    renderTable();
  }

  return { render, viewHistory, exportExcel, remove };
})();
