/* ============================================================
   collateral.js — collateral records (linked to a loan), mirrors
   the paper "Loan Collateral Agreement" form
   ============================================================ */

const Collateral = (() => {
  function render() {
    const rows = [...DB.all("collateral")].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    const root = document.getElementById("viewRoot");
    root.innerHTML = `
      <div class="ledger-rule"></div>
      <div class="panel">
        <div class="panel-head">
          <div>
            <h2>Collateral Agreements</h2>
            <div class="desc">Items pledged as security against a loan. Add or edit collateral from within a loan application.</div>
          </div>
          <div class="row-actions">
            <button class="btn btn-outline btn-sm" onclick="Collateral.exportExcel()">⬇ Excel</button>
            <a href="print-list.html?type=collateral" target="_blank" class="btn btn-outline btn-sm">🖨 Print List</a>
          </div>
        </div>
        ${rows.length ? `
          <div class="table-wrap">
            <table>
              <thead><tr><th>Reference</th><th>Loan</th><th>Client</th><th>Type</th><th>Description</th><th>Value</th><th>Date Added</th></tr></thead>
              <tbody>
                ${rows.map((c) => {
                  const loan = DB.getById("loans", c.loanId);
                  const client = loan ? DB.getById("clients", loan.clientId) : null;
                  return `<tr>
                    <td class="ref-code">${c.refCode}</td>
                    <td>${loan ? `<a href="#" onclick="Applications.view(${loan.id}); return false;">${loan.refCode}</a>` : "—"}</td>
                    <td>${UI.escapeHtml(client?.fullName) || "—"}</td>
                    <td>${UI.escapeHtml(c.collateralType)}</td>
                    <td class="small text-muted">${UI.escapeHtml(c.description) || (c.vehicleMake ? `${UI.escapeHtml(c.vehicleMake)} · ${UI.escapeHtml(c.vehicleSerial) || "no serial"}` : "—")}</td>
                    <td>${UI.money(c.estimatedValue)}</td>
                    <td class="small text-muted">${UI.dateFmt(c.createdAt)}</td>
                  </tr>`;
                }).join("")}
              </tbody>
            </table>
          </div>
        ` : `<div class="empty-state"><div class="ic">▣</div><p>No collateral has been recorded yet. Tick "This loan is secured with collateral" while entering an application.</p></div>`}
      </div>
    `;
  }

  function exportExcel() {
    const rows = [...DB.all("collateral")].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).map((c) => {
      const loan = DB.getById("loans", c.loanId);
      const client = loan ? DB.getById("clients", loan.clientId) : null;
      return {
        Reference: c.refCode,
        "Loan Reference": loan?.refCode || "",
        Client: client?.fullName || "",
        Type: c.collateralType,
        Description: c.description || "",
        "Vehicle Make": c.vehicleMake || "",
        "Vehicle Serial No": c.vehicleSerial || "",
        "Estimated Value": c.estimatedValue || 0,
        "Date Added": UI.dateFmt(c.createdAt),
      };
    });
    UI.exportExcel(`collateral-${new Date().toISOString().slice(0, 10)}.xlsx`, "Collateral", rows);
  }

  return { render, exportExcel };
})();
