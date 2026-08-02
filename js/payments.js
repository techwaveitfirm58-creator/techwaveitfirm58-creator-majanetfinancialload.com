/* ============================================================
   payments.js — loan repayment / installment history
   ============================================================ */

const Payments = (() => {
  function forLoan(loanId) {
    return DB.all("payments").filter((p) => p.loanId === loanId);
  }

  function totalPaid(loanId) {
    return forLoan(loanId).reduce((sum, p) => sum + Number(p.amount || 0), 0);
  }

  function balance(loanId) {
    const loan = DB.getById("loans", loanId);
    if (!loan) return 0;
    const total = Number(loan.totalToPay || loan.amountRequested || 0);
    return Math.max(0, total - totalPaid(loanId));
  }

  // ---------------------------------------------------------------
  // Record a payment (from the application view modal, or the
  // Payment History page)
  // ---------------------------------------------------------------
  function openRecordForm(loanId) {
    const loan = DB.getById("loans", loanId);
    const client = DB.getById("clients", loan.clientId);
    const bal = balance(loanId);

    UI.openModal(`
      <h3>Record Payment</h3>
      <p class="small">${loan.refCode} — ${UI.escapeHtml(client?.fullName)} · Balance: <b>${UI.money(bal)}</b></p>
      <form id="paymentForm" style="margin-top:14px;">
        <div class="field-row">
          <div>
            <label for="pAmount">Amount Received (USD)</label>
            <input type="number" step="0.01" id="pAmount" required max="${bal > 0 ? bal : ""}" />
          </div>
          <div>
            <label for="pDate">Payment Date</label>
            <input type="date" id="pDate" required value="${new Date().toISOString().slice(0, 10)}" />
          </div>
        </div>
        <label for="pMethod">Payment Method</label>
        <select id="pMethod">
          <option>Cash</option>
          <option>Bank</option>
          <option>Mobile Money</option>
        </select>
        <label for="pNotes">Notes</label>
        <textarea id="pNotes" placeholder="Optional"></textarea>
        <div class="modal-close-row">
          <button type="button" class="btn btn-outline btn-sm" onclick="UI.closeModal()">Cancel</button>
          <button type="submit" class="btn btn-primary btn-sm">Save Payment</button>
        </div>
      </form>
    `);

    document.getElementById("paymentForm").addEventListener("submit", (e) => {
      e.preventDefault();
      record(loanId);
    });
  }

  function record(loanId) {
    const amount = parseFloat(document.getElementById("pAmount").value) || 0;
    if (amount <= 0) {
      UI.toast("Enter a payment amount greater than zero.", "error");
      return;
    }
    const loan = DB.getById("loans", loanId);
    const user = Auth.currentUser();
    const id = DB.nextId("payments");

    DB.insert("payments", {
      id,
      refCode: DB.refCode("PMT", id),
      loanId,
      amount,
      method: document.getElementById("pMethod").value,
      paymentDate: document.getElementById("pDate").value,
      notes: document.getElementById("pNotes").value.trim(),
      recordedBy: user.id,
      recordedByName: user.fullName,
      createdAt: new Date().toISOString(),
    });

    // Auto-advance a Pending/Approved loan to Active on first payment,
    // and to Closed once fully paid.
    const newBalance = balance(loanId);
    if (newBalance <= 0 && loan.status !== "Closed") {
      DB.update("loans", loanId, { status: "Closed" });
    } else if (loan.status === "Pending" || loan.status === "Approved") {
      DB.update("loans", loanId, { status: "Active" });
    }

    DB.logAudit({
      userId: user.id,
      username: user.username,
      action: "Record Payment",
      details: `${UI.money(amount)} received for ${loan.refCode}`,
    });

    UI.closeModal();
    UI.toast("Payment recorded.", "success");

    // Refresh whichever view is currently open
    if (window.location.hash === "#payments") render();
    else if (window.location.hash === "#applications") Applications.renderList();
    else Applications.view(loanId);
  }

  function remove(paymentId) {
    const payment = DB.getById("payments", paymentId);
    if (!payment) return;
    if (!UI.confirmAction(`Delete this payment of ${UI.money(payment.amount)}?`)) return;
    DB.remove("payments", paymentId);
    const user = Auth.currentUser();
    DB.logAudit({ userId: user.id, username: user.username, action: "Delete Payment", details: `Deleted ${payment.refCode}` });
    UI.toast("Payment deleted.", "info");
    render();
  }

  // ---------------------------------------------------------------
  // Payment History page (all payments, across all loans)
  // ---------------------------------------------------------------
  function render() {
    const root = document.getElementById("viewRoot");
    root.innerHTML = `
      <div class="ledger-rule"></div>
      <div class="panel">
        <div class="panel-head">
          <div>
            <h2>Payment History</h2>
            <div class="desc">Every installment received against a loan.</div>
          </div>
          <div class="row-actions">
            <button class="btn btn-outline btn-sm" onclick="Payments.exportExcel()">⬇ Excel</button>
            <a href="print-list.html?type=payments" target="_blank" class="btn btn-outline btn-sm">🖨 Print List</a>
          </div>
        </div>

        <div class="filters-row">
          <input type="text" id="paySearch" class="search-input" placeholder="Search by client or reference…" />
        </div>

        <div id="paymentTableHolder"></div>
      </div>
    `;
    document.getElementById("paySearch").addEventListener("input", renderTable);
    renderTable();
  }

  function renderTable() {
    const q = (document.getElementById("paySearch")?.value || "").toLowerCase();
    let rows = [...DB.all("payments")].sort((a, b) => new Date(b.paymentDate) - new Date(a.paymentDate));

    rows = rows.filter((p) => {
      const loan = DB.getById("loans", p.loanId);
      const client = loan ? DB.getById("clients", loan.clientId) : null;
      const text = `${loan?.refCode || ""} ${client?.fullName || ""} ${p.refCode}`.toLowerCase();
      return !q || text.includes(q);
    });

    const holder = document.getElementById("paymentTableHolder");
    if (!rows.length) {
      holder.innerHTML = `<div class="empty-state"><div class="ic">$</div><p>No payments recorded yet. Open an application and choose "Record Payment".</p></div>`;
      return;
    }

    holder.innerHTML = `
      <div class="table-wrap">
        <table>
          <thead><tr><th>Receipt</th><th>Loan</th><th>Client</th><th>Amount</th><th>Method</th><th>Date</th><th>Recorded By</th><th></th></tr></thead>
          <tbody>
            ${rows.map((p) => {
              const loan = DB.getById("loans", p.loanId);
              const client = loan ? DB.getById("clients", loan.clientId) : null;
              return `<tr>
                <td class="ref-code">${p.refCode}</td>
                <td>${loan ? `<a href="#" onclick="Applications.view(${loan.id}); return false;">${loan.refCode}</a>` : "—"}</td>
                <td>
                  <div style="display:flex; align-items:center; gap:8px;">
                    ${UI.avatarHtml(client?.fullName, client?.photo, 26)}
                    <span>${UI.escapeHtml(client?.fullName) || "—"}</span>
                  </div>
                </td>
                <td>${UI.money(p.amount)}</td>
                <td>${UI.escapeHtml(p.method)}</td>
                <td class="small text-muted">${UI.dateFmt(p.paymentDate)}</td>
                <td class="small text-muted">${UI.escapeHtml(p.recordedByName)}</td>
                <td><button class="btn btn-ghost btn-sm" onclick="Payments.remove(${p.id})">Delete</button></td>
              </tr>`;
            }).join("")}
          </tbody>
        </table>
      </div>`;
  }

  function exportExcel() {
    const rows = [...DB.all("payments")]
      .sort((a, b) => new Date(b.paymentDate) - new Date(a.paymentDate))
      .map((p) => {
        const loan = DB.getById("loans", p.loanId);
        const client = loan ? DB.getById("clients", loan.clientId) : null;
        return {
          Receipt: p.refCode,
          "Loan Reference": loan?.refCode || "",
          Client: client?.fullName || "",
          "Amount Received": p.amount,
          Method: p.method,
          "Payment Date": UI.dateFmt(p.paymentDate),
          "Recorded By": p.recordedByName,
          Notes: p.notes || "",
        };
      });
    UI.exportExcel(`payment-history-${new Date().toISOString().slice(0, 10)}.xlsx`, "Payments", rows);
  }

  return { render, openRecordForm, record, remove, exportExcel, totalPaid, balance, forLoan };
})();
