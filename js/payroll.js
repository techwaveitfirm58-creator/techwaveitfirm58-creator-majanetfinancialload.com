/* ============================================================
   payroll.js — staff payroll records (Administrator only)
   ============================================================ */

const Payroll = (() => {
  function render() {
    const total = DB.all("payroll").reduce((s, p) => s + Number(p.amount || 0), 0);
    const paid = DB.all("payroll").filter((p) => p.status === "Paid").reduce((s, p) => s + Number(p.amount || 0), 0);
    const pending = total - paid;

    const root = document.getElementById("viewRoot");
    root.innerHTML = `
      <div class="ledger-rule"></div>
      <div class="stat-grid" style="grid-template-columns:repeat(3,1fr);">
        <div class="stat-card ic-purple"><div class="stat-ic">$</div><div class="stat-body"><div class="val">${UI.money(total)}</div><div class="lbl">Total Payroll</div></div></div>
        <div class="stat-card ic-blue"><div class="stat-ic">✓</div><div class="stat-body"><div class="val text-success">${UI.money(paid)}</div><div class="lbl">Paid Out</div></div></div>
        <div class="stat-card ic-orange"><div class="stat-ic">⏳</div><div class="stat-body"><div class="val text-danger">${UI.money(pending)}</div><div class="lbl">Pending</div></div></div>
      </div>

      <div class="panel">
        <div class="panel-head">
          <div>
            <h2>Payroll</h2>
            <div class="desc">Staff salary records, by pay period.</div>
          </div>
          <div class="row-actions">
            <button class="btn btn-outline btn-sm" onclick="Payroll.exportExcel()">⬇ Excel</button>
            <a href="print-list.html?type=payroll" target="_blank" class="btn btn-outline btn-sm">🖨 Print List</a>
            <button class="btn btn-accent btn-sm" onclick="Payroll.openForm()">＋ Add Entry</button>
          </div>
        </div>
        <div id="payrollTableHolder"></div>
      </div>
    `;
    renderTable();
  }

  function renderTable() {
    const rows = [...DB.all("payroll")].sort((a, b) => new Date(b.payDate) - new Date(a.payDate));
    const holder = document.getElementById("payrollTableHolder");
    if (!rows.length) {
      holder.innerHTML = `<div class="empty-state"><div class="ic">$</div><p>No payroll entries yet.</p></div>`;
      return;
    }
    holder.innerHTML = `
      <div class="table-wrap">
        <table>
          <thead><tr><th></th><th>Employee</th><th>Position</th><th>Pay Period</th><th>Amount</th><th>Status</th><th>Pay Date</th><th></th></tr></thead>
          <tbody>
            ${rows.map((p) => `
              <tr>
                <td>${UI.avatarHtml(p.employeeName, p.photo, 28)}</td>
                <td>${UI.escapeHtml(p.employeeName)}</td>
                <td>${UI.escapeHtml(p.position) || "—"}</td>
                <td>${UI.escapeHtml(p.payPeriod) || "—"}</td>
                <td>${UI.money(p.amount)}</td>
                <td><span class="pill ${p.status === "Paid" ? "pill-enabled" : "pill-pending"}">${p.status}</span></td>
                <td class="small text-muted">${UI.dateFmt(p.payDate)}</td>
                <td>
                  <div class="row-actions">
                    <button class="btn btn-ghost btn-sm" onclick="Payroll.openForm(${p.id})">Edit</button>
                    <button class="btn btn-ghost btn-sm" onclick="Payroll.remove(${p.id})">Delete</button>
                  </div>
                </td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>`;
  }

  function openForm(editId) {
    const isEdit = !!editId;
    const entry = isEdit ? DB.getById("payroll", editId) : null;
    const users = DB.all("users");

    UI.openModal(`
      <h3>${isEdit ? "Edit Payroll Entry" : "Add Payroll Entry"}</h3>
      <form id="payrollForm" style="margin-top:14px;">
        <label for="pEmployee">Employee Name</label>
        <input type="text" id="pEmployee" required list="employeeSuggestions" value="${UI.escapeHtml(entry?.employeeName)}" />
        <datalist id="employeeSuggestions">
          ${users.map((u) => `<option value="${UI.escapeHtml(u.fullName)}">`).join("")}
        </datalist>

        <div class="field-row">
          <div>
            <label for="pPosition">Position</label>
            <input type="text" id="pPosition" value="${UI.escapeHtml(entry?.position)}" />
          </div>
          <div>
            <label for="pPeriod">Pay Period</label>
            <input type="text" id="pPeriod" placeholder="e.g. August 2026" value="${UI.escapeHtml(entry?.payPeriod)}" />
          </div>
        </div>
        <div class="field-row">
          <div>
            <label for="pAmount">Amount (USD)</label>
            <input type="number" step="0.01" id="pAmount" required value="${entry?.amount ?? ""}" />
          </div>
          <div>
            <label for="pDate">Pay Date</label>
            <input type="date" id="pDate" required value="${entry?.payDate || new Date().toISOString().slice(0, 10)}" />
          </div>
        </div>
        <label for="pStatus">Status</label>
        <select id="pStatus">
          <option ${entry?.status === "Paid" ? "selected" : ""}>Paid</option>
          <option ${!entry || entry.status === "Pending" ? "selected" : ""}>Pending</option>
        </select>

        <div class="modal-close-row">
          <button type="button" class="btn btn-outline btn-sm" onclick="UI.closeModal()">Cancel</button>
          <button type="submit" class="btn btn-primary btn-sm">${isEdit ? "Save Changes" : "Add Entry"}</button>
        </div>
      </form>
    `);

    document.getElementById("payrollForm").addEventListener("submit", (e) => {
      e.preventDefault();
      save(editId);
    });
  }

  function save(editId) {
    const employeeName = document.getElementById("pEmployee").value.trim();
    const amount = parseFloat(document.getElementById("pAmount").value) || 0;
    if (!employeeName || amount <= 0) {
      UI.toast("Enter an employee name and an amount greater than zero.", "error");
      return;
    }
    const data = {
      employeeName,
      position: document.getElementById("pPosition").value.trim(),
      payPeriod: document.getElementById("pPeriod").value.trim(),
      amount,
      payDate: document.getElementById("pDate").value,
      status: document.getElementById("pStatus").value,
    };
    const matchedUser = DB.all("users").find((u) => u.fullName.toLowerCase() === employeeName.toLowerCase());
    if (matchedUser?.photo) data.photo = matchedUser.photo;

    const user = Auth.currentUser();
    if (editId) {
      DB.update("payroll", editId, data);
      DB.logAudit({ userId: user.id, username: user.username, action: "Edit Payroll", details: `Updated payroll entry for ${employeeName}` });
    } else {
      const id = DB.nextId("payroll");
      DB.insert("payroll", { id, refCode: DB.refCode("PAY", id), createdAt: new Date().toISOString(), ...data });
      DB.logAudit({ userId: user.id, username: user.username, action: "Add Payroll", details: `Added payroll entry for ${employeeName} (${UI.money(amount)})` });
    }
    UI.closeModal();
    UI.toast("Payroll saved.", "success");
    render();
  }

  function remove(id) {
    const entry = DB.getById("payroll", id);
    if (!UI.confirmAction(`Delete the payroll entry for ${entry.employeeName}?`)) return;
    DB.remove("payroll", id);
    const user = Auth.currentUser();
    DB.logAudit({ userId: user.id, username: user.username, action: "Delete Payroll", details: `Removed payroll entry for ${entry.employeeName}` });
    UI.toast("Payroll entry deleted.", "info");
    render();
  }

  function exportExcel() {
    const rows = [...DB.all("payroll")].sort((a, b) => new Date(b.payDate) - new Date(a.payDate)).map((p) => ({
      Employee: p.employeeName,
      Position: p.position || "",
      "Pay Period": p.payPeriod || "",
      Amount: p.amount,
      Status: p.status,
      "Pay Date": UI.dateFmt(p.payDate),
    }));
    UI.exportExcel(`payroll-${new Date().toISOString().slice(0, 10)}.xlsx`, "Payroll", rows);
  }

  function totalAmount() {
    return DB.all("payroll").reduce((s, p) => s + Number(p.amount || 0), 0);
  }

  return { render, openForm, save, remove, exportExcel, totalAmount };
})();
