/* ============================================================
   dashboard.js — overview stats
   ============================================================ */

const Dashboard = (() => {
  function render() {
    const loans = DB.all("loans");
    const clients = DB.all("clients");
    const collateral = DB.all("collateral");

    const pending = loans.filter((l) => l.status === "Pending").length;
    const approved = loans.filter((l) => l.status === "Approved" || l.status === "Active").length;
    const rejected = loans.filter((l) => l.status === "Rejected").length;
    const totalRequested = loans.reduce((sum, l) => sum + Number(l.amountRequested || 0), 0);
    const totalDisbursed = loans
      .filter((l) => ["Approved", "Active", "Closed"].includes(l.status))
      .reduce((sum, l) => sum + Number(l.amountRequested || 0), 0);
    const totalCollected = DB.all("payments").reduce((sum, p) => sum + Number(p.amount || 0), 0);
    const totalOutstanding = loans
      .filter((l) => l.status !== "Rejected" && l.status !== "Closed")
      .reduce((sum, l) => sum + Payments.balance(l.id), 0);

    const recent = [...loans].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 6);

    const root = document.getElementById("viewRoot");
    root.innerHTML = `
      <div class="ledger-rule"></div>
      <div class="stat-grid">
        <div class="stat-card ic-purple">
          <div class="stat-ic">◍</div>
          <div class="stat-body">
            <div class="val">${clients.length}</div>
            <div class="lbl">Total Clients</div>
            <div class="sub text-muted">${collateral.length} collateral record(s) on file</div>
          </div>
        </div>
        <div class="stat-card ic-blue">
          <div class="stat-ic">▤</div>
          <div class="stat-body">
            <div class="val">${loans.length}</div>
            <div class="lbl">Total Applications</div>
            <div class="sub"><span class="text-danger">${pending} pending review</span></div>
          </div>
        </div>
        <div class="stat-card ic-orange">
          <div class="stat-ic">✓</div>
          <div class="stat-body">
            <div class="val">${approved}</div>
            <div class="lbl">Approved / Active</div>
            <div class="sub text-muted">${rejected} rejected</div>
          </div>
        </div>
        <div class="stat-card ic-pink">
          <div class="stat-ic">$</div>
          <div class="stat-body">
            <div class="val">${UI.money(totalRequested)}</div>
            <div class="lbl">Amount Requested</div>
            <div class="sub text-muted">${UI.money(totalDisbursed)} approved / disbursed</div>
          </div>
        </div>
        <div class="stat-card ic-purple">
          <div class="stat-ic">⬆</div>
          <div class="stat-body">
            <div class="val">${UI.money(totalCollected)}</div>
            <div class="lbl">Amount Collected</div>
            <div class="sub"><a href="#payments">View payment history →</a></div>
          </div>
        </div>
        <div class="stat-card ic-blue">
          <div class="stat-ic">⚠</div>
          <div class="stat-body">
            <div class="val" style="color:var(--color-danger);">${UI.money(totalOutstanding)}</div>
            <div class="lbl">Total To Be Returned</div>
            <div class="sub text-muted">Outstanding balance owed to the company</div>
          </div>
        </div>
      </div>

      <div class="chart-grid">
        <div class="chart-card">
          <h3>Applications by Status</h3>
          <div class="desc">Where every application currently stands.</div>
          <canvas id="statusChart" height="200"></canvas>
        </div>
        <div class="chart-card">
          <h3>Collections — Last 6 Months</h3>
          <div class="desc">Total payments received, by month.</div>
          <canvas id="collectionsChart" height="200"></canvas>
        </div>
      </div>

      <div class="panel">
        <div class="panel-head">
          <div>
            <h2>Recent Applications</h2>
            <div class="desc">The latest client forms entered into the system.</div>
          </div>
          <a href="#new-application" class="btn btn-accent btn-sm">＋ New Application</a>
        </div>
        ${recent.length ? renderRecentTable(recent) : emptyState()}
      </div>

      <div class="panel">
        <div class="panel-head">
          <div>
            <h2>Getting Started</h2>
            <div class="desc">A quick guide for staff entering paper forms into the system.</div>
          </div>
        </div>
        <ol style="margin:0; padding-left:20px; color:var(--color-muted); font-size:13.5px; line-height:1.9;">
          <li>When a client returns a filled paper form, open <b>New Application</b> and choose Business or Salary Employee.</li>
          <li>Enter the client's details exactly as written on the form, then the loan and guarantor details.</li>
          <li>If the client pledged collateral, tick <b>Add collateral for this loan</b> and complete that section.</li>
          <li>Save the record — it appears immediately under <b>Applications</b> with a reference number.</li>
          <li>Update the status (Pending → Approved / Rejected → Active → Closed) as the loan progresses.</li>
          <li>Use <b>Backup &amp; Restore</b> regularly to export a copy of the data, since it lives in this browser only.</li>
        </ol>
      </div>
    `;
    renderCharts(loans);
  }

  function renderCharts(loans) {
    if (typeof Chart === "undefined") return;

    // Applications by status — doughnut
    const statusCounts = {};
    ["Pending", "Approved", "Active", "Closed", "Rejected"].forEach((s) => {
      statusCounts[s] = loans.filter((l) => l.status === s).length;
    });
    const statusCtx = document.getElementById("statusChart");
    if (statusCtx) {
      new Chart(statusCtx, {
        type: "doughnut",
        data: {
          labels: Object.keys(statusCounts),
          datasets: [{
            data: Object.values(statusCounts),
            backgroundColor: ["#D98E04", "#2F8F5B", "#2A5D8C", "#5B4C9B", "#C0392B"],
            borderWidth: 0,
          }],
        },
        options: { plugins: { legend: { position: "bottom", labels: { boxWidth: 10, font: { size: 11 } } } } },
      });
    }

    // Collections over the last 6 months — bar
    const months = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months.push({ key: `${d.getFullYear()}-${d.getMonth()}`, label: d.toLocaleDateString("en-US", { month: "short", year: "2-digit" }) });
    }
    const payments = DB.all("payments");
    const collectionTotals = months.map((m) => {
      return payments
        .filter((p) => {
          const d = new Date(p.paymentDate);
          return `${d.getFullYear()}-${d.getMonth()}` === m.key;
        })
        .reduce((s, p) => s + Number(p.amount || 0), 0);
    });
    const collectionsCtx = document.getElementById("collectionsChart");
    if (collectionsCtx) {
      new Chart(collectionsCtx, {
        type: "bar",
        data: {
          labels: months.map((m) => m.label),
          datasets: [{ data: collectionTotals, backgroundColor: "#10453B", borderRadius: 6 }],
        },
        options: { plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true } } },
      });
    }
  }

  function renderRecentTable(recent) {
    return `
      <div class="table-wrap">
        <table>
          <thead>
            <tr><th>Reference</th><th>Client</th><th>Type</th><th>Amount</th><th>Status</th><th>Date</th></tr>
          </thead>
          <tbody>
            ${recent.map((l) => {
              const client = DB.getById("clients", l.clientId);
              return `<tr>
                <td class="ref-code">${l.refCode}</td>
                <td>${UI.escapeHtml(client ? client.fullName : "—")}</td>
                <td>${l.applicantType === "business" ? "Business" : "Salary Employee"}</td>
                <td>${UI.money(l.amountRequested)}</td>
                <td>${Applications.statusPill(l.status)}</td>
                <td class="small text-muted">${UI.dateFmt(l.createdAt)}</td>
              </tr>`;
            }).join("")}
          </tbody>
        </table>
      </div>`;
  }

  function emptyState() {
    return `<div class="empty-state"><div class="ic">▤</div><p>No applications have been entered yet.</p></div>`;
  }

  return { render };
})();
