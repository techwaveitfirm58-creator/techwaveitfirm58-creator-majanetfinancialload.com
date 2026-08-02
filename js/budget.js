/* ============================================================
   budget.js — company budget ledger + total income/expense
   (Administrator only)
   ============================================================ */

const Budget = (() => {
  const INCOME_CATEGORIES = ["Loan Interest", "Processing Fees", "Grants / Capital", "Other Income"];
  const EXPENSE_CATEGORIES = ["Payroll", "Rent", "Utilities", "Office Supplies", "Transport", "Marketing", "Other Expense"];

  function manualTotals() {
    const entries = DB.all("budget");
    const income = entries.filter((e) => e.type === "Income").reduce((s, e) => s + Number(e.amount || 0), 0);
    const expense = entries.filter((e) => e.type === "Expense").reduce((s, e) => s + Number(e.amount || 0), 0);
    return { income, expense };
  }

  function companyTotals() {
    const collections = DB.all("payments").reduce((s, p) => s + Number(p.amount || 0), 0);
    const payroll = Payroll.totalAmount();
    const manual = manualTotals();
    const totalIncome = collections + manual.income;
    const totalExpense = payroll + manual.expense;
    return { collections, payroll, manual, totalIncome, totalExpense, net: totalIncome - totalExpense };
  }

  function render() {
    const t = companyTotals();

    const root = document.getElementById("viewRoot");
    root.innerHTML = `
      <div class="ledger-rule"></div>
      <div class="stat-grid" style="grid-template-columns:repeat(3,1fr);">
        <div class="stat-card ic-purple">
          <div class="stat-ic">⬆</div>
          <div class="stat-body">
            <div class="val text-success">${UI.money(t.totalIncome)}</div>
            <div class="lbl">Total Income</div>
            <div class="sub text-muted">Loan collections ${UI.money(t.collections)} + manual ${UI.money(t.manual.income)}</div>
          </div>
        </div>
        <div class="stat-card ic-pink">
          <div class="stat-ic">⬇</div>
          <div class="stat-body">
            <div class="val text-danger">${UI.money(t.totalExpense)}</div>
            <div class="lbl">Total Expenses</div>
            <div class="sub text-muted">Payroll ${UI.money(t.payroll)} + manual ${UI.money(t.manual.expense)}</div>
          </div>
        </div>
        <div class="stat-card ic-blue">
          <div class="stat-ic">Σ</div>
          <div class="stat-body">
            <div class="val" style="color:${t.net >= 0 ? "var(--color-success)" : "var(--color-danger)"};">${UI.money(t.net)}</div>
            <div class="lbl">Net Position</div>
            <div class="sub text-muted">Income minus expenses, all sources</div>
          </div>
        </div>
      </div>

      <div class="panel">
        <div class="panel-head">
          <div>
            <h3 style="margin-bottom:2px;">Income vs. Expenses</h3>
            <div class="desc">Company-wide totals, including automatic loan collections and payroll.</div>
          </div>
        </div>
        <canvas id="budgetChart" height="90"></canvas>
      </div>

      <div class="panel">
        <div class="panel-head">
          <div>
            <h2>Budget Ledger</h2>
            <div class="desc">Manually logged income and expenses outside of loan collections and payroll.</div>
          </div>
          <div class="row-actions">
            <button class="btn btn-outline btn-sm" onclick="Budget.exportExcel()">⬇ Excel</button>
            <a href="print-list.html?type=budget" target="_blank" class="btn btn-outline btn-sm">🖨 Print List</a>
            <button class="btn btn-accent btn-sm" onclick="Budget.openForm()">＋ Add Entry</button>
          </div>
        </div>
        <div id="budgetTableHolder"></div>
      </div>
    `;
    renderTable();
    renderChart(t);
  }

  function renderChart(t) {
    const ctx = document.getElementById("budgetChart");
    if (!ctx || typeof Chart === "undefined") return;
    new Chart(ctx, {
      type: "bar",
      data: {
        labels: ["Loan Collections", "Manual Income", "Payroll", "Manual Expenses"],
        datasets: [{
          data: [t.collections, t.manual.income, t.payroll, t.manual.expense],
          backgroundColor: ["#2F8F5B", "#7FBF9C", "#C0392B", "#E08F82"],
          borderRadius: 6,
        }],
      },
      options: {
        plugins: { legend: { display: false } },
        scales: { y: { beginAtZero: true } },
      },
    });
  }

  function renderTable() {
    const rows = [...DB.all("budget")].sort((a, b) => new Date(b.date) - new Date(a.date));
    const holder = document.getElementById("budgetTableHolder");
    if (!rows.length) {
      holder.innerHTML = `<div class="empty-state"><div class="ic">$</div><p>No manual budget entries yet.</p></div>`;
      return;
    }
    holder.innerHTML = `
      <div class="table-wrap">
        <table>
          <thead><tr><th>Type</th><th>Category</th><th>Description</th><th>Amount</th><th>Date</th><th>Recorded By</th><th></th></tr></thead>
          <tbody>
            ${rows.map((e) => `
              <tr>
                <td><span class="pill ${e.type === "Income" ? "pill-enabled" : "pill-disabled"}">${e.type}</span></td>
                <td>${UI.escapeHtml(e.category)}</td>
                <td class="small text-muted">${UI.escapeHtml(e.description) || "—"}</td>
                <td>${UI.money(e.amount)}</td>
                <td class="small text-muted">${UI.dateFmt(e.date)}</td>
                <td class="small text-muted">${UI.escapeHtml(e.recordedByName)}</td>
                <td><button class="btn btn-ghost btn-sm" onclick="Budget.remove(${e.id})">Delete</button></td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>`;
  }

  function openForm() {
    UI.openModal(`
      <h3>Add Budget Entry</h3>
      <form id="budgetForm" style="margin-top:14px;">
        <div class="radio-group">
          <label><input type="radio" name="bType" value="Income" checked/> Income</label>
          <label><input type="radio" name="bType" value="Expense"/> Expense</label>
        </div>
        <label for="bCategory">Category</label>
        <select id="bCategory"></select>
        <div class="field-row">
          <div>
            <label for="bAmount">Amount (USD)</label>
            <input type="number" step="0.01" id="bAmount" required />
          </div>
          <div>
            <label for="bDate">Date</label>
            <input type="date" id="bDate" required value="${new Date().toISOString().slice(0, 10)}" />
          </div>
        </div>
        <label for="bDesc">Description</label>
        <textarea id="bDesc" placeholder="Optional"></textarea>
        <div class="modal-close-row">
          <button type="button" class="btn btn-outline btn-sm" onclick="UI.closeModal()">Cancel</button>
          <button type="submit" class="btn btn-primary btn-sm">Save Entry</button>
        </div>
      </form>
    `);

    const catSelect = document.getElementById("bCategory");
    function fillCategories() {
      const type = document.querySelector('input[name="bType"]:checked').value;
      const cats = type === "Income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
      catSelect.innerHTML = cats.map((c) => `<option>${c}</option>`).join("");
    }
    fillCategories();
    document.querySelectorAll('input[name="bType"]').forEach((r) => r.addEventListener("change", fillCategories));

    document.getElementById("budgetForm").addEventListener("submit", (e) => {
      e.preventDefault();
      save();
    });
  }

  function save() {
    const amount = parseFloat(document.getElementById("bAmount").value) || 0;
    if (amount <= 0) {
      UI.toast("Enter an amount greater than zero.", "error");
      return;
    }
    const user = Auth.currentUser();
    const id = DB.nextId("budget");
    const data = {
      id,
      refCode: DB.refCode("BUD", id),
      type: document.querySelector('input[name="bType"]:checked').value,
      category: document.getElementById("bCategory").value,
      amount,
      date: document.getElementById("bDate").value,
      description: document.getElementById("bDesc").value.trim(),
      recordedBy: user.id,
      recordedByName: user.fullName,
      createdAt: new Date().toISOString(),
    };
    DB.insert("budget", data);
    DB.logAudit({ userId: user.id, username: user.username, action: "Add Budget Entry", details: `${data.type}: ${data.category} — ${UI.money(amount)}` });
    UI.closeModal();
    UI.toast("Budget entry added.", "success");
    render();
  }

  function remove(id) {
    const entry = DB.getById("budget", id);
    if (!UI.confirmAction(`Delete this ${entry.type.toLowerCase()} entry (${UI.money(entry.amount)})?`)) return;
    DB.remove("budget", id);
    const user = Auth.currentUser();
    DB.logAudit({ userId: user.id, username: user.username, action: "Delete Budget Entry", details: `Removed ${entry.type} entry: ${entry.category}` });
    UI.toast("Entry deleted.", "info");
    render();
  }

  function exportExcel() {
    const rows = [...DB.all("budget")].sort((a, b) => new Date(b.date) - new Date(a.date)).map((e) => ({
      Type: e.type,
      Category: e.category,
      Description: e.description || "",
      Amount: e.amount,
      Date: UI.dateFmt(e.date),
      "Recorded By": e.recordedByName,
    }));
    UI.exportExcel(`budget-${new Date().toISOString().slice(0, 10)}.xlsx`, "Budget", rows);
  }

  return { render, openForm, remove, exportExcel, companyTotals };
})();
