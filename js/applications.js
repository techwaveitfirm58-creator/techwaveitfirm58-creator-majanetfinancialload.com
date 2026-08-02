/* ============================================================
   applications.js — new/edit loan application form + records list
   Mirrors the paper "Loan Application Form" (Business & Salary
   Employee variants) so staff can enter a returned form exactly
   as it reads on paper.
   ============================================================ */

const Applications = (() => {
  const STATUSES = ["Pending", "Approved", "Active", "Closed", "Rejected"];

  function statusPill(status) {
    const cls = {
      Pending: "pill-pending",
      Approved: "pill-approved",
      Active: "pill-active",
      Closed: "pill-closed",
      Rejected: "pill-rejected",
    }[status] || "pill-pending";
    return `<span class="pill ${cls}">${status}</span>`;
  }

  // ---------------------------------------------------------------
  // NEW / EDIT FORM
  // ---------------------------------------------------------------
  function renderNew(editId) {
    const isEdit = !!editId;
    const loan = isEdit ? DB.getById("loans", editId) : null;
    const client = isEdit ? DB.getById("clients", loan.clientId) : null;
    const collateral = isEdit ? DB.all("collateral").find((c) => c.loanId === editId) : null;
    const settings = DB.getSettings();

    const type = loan ? loan.applicantType : "business";

    const root = document.getElementById("viewRoot");
    root.innerHTML = `
      <div class="ledger-rule"></div>
      <div class="panel">
        <div class="panel-head">
          <div>
            <h2>${isEdit ? "Edit Application" : "New Loan Application"}</h2>
            <div class="desc">${isEdit ? `Reference ${loan.refCode}` : "Enter the client's returned paper form into the system."}</div>
          </div>
          ${isEdit ? `<a href="print.html?id=${loan.id}" target="_blank" class="btn btn-outline btn-sm">🖨 Print Form</a>` : ""}
        </div>

        <form id="appForm" autocomplete="off">
          <fieldset>
            <legend>1. Applicant Type</legend>
            <div class="radio-group">
              <label><input type="radio" name="applicantType" value="business" ${type === "business" ? "checked" : ""}/> Business / Self-Employed</label>
              <label><input type="radio" name="applicantType" value="employee" ${type === "employee" ? "checked" : ""}/> Salary Employee</label>
            </div>
          </fieldset>

          <fieldset>
            <legend>2. Applicant's Personal Information</legend>
            <div class="field-row">
              <div>
                <label for="fullName">Full Name of Borrower</label>
                <input type="text" id="fullName" required value="${UI.escapeHtml(client?.fullName)}" />
              </div>
              <div>
                <label for="phone">Phone Number</label>
                <input type="text" id="phone" required value="${UI.escapeHtml(client?.phone)}" />
              </div>
            </div>
            <div class="field-row-3">
              <div>
                <label for="gender">Gender</label>
                <select id="gender">
                  <option value="Male" ${client?.gender === "Male" ? "selected" : ""}>Male</option>
                  <option value="Female" ${client?.gender === "Female" ? "selected" : ""}>Female</option>
                </select>
              </div>
              <div>
                <label for="dob">Date of Birth</label>
                <input type="date" id="dob" value="${client?.dob || ""}" />
              </div>
              <div>
                <label for="maritalStatus">Marital Status</label>
                <select id="maritalStatus">
                  ${["Single", "Married", "Divorced", "Widowed"].map((m) => `<option ${client?.maritalStatus === m ? "selected" : ""}>${m}</option>`).join("")}
                </select>
              </div>
            </div>
            <div class="field-row">
              <div>
                <label for="idType">ID Type</label>
                <select id="idType">
                  ${["National ID", "Voter's Card", "Passport"].map((t) => `<option ${client?.idType === t ? "selected" : ""}>${t}</option>`).join("")}
                </select>
              </div>
              <div>
                <label for="idNumber">ID Number</label>
                <input type="text" id="idNumber" value="${UI.escapeHtml(client?.idNumber)}" />
              </div>
            </div>
            <label for="address">Residential Address</label>
            <input type="text" id="address" value="${UI.escapeHtml(client?.address)}" />

            <label for="photoInput">Applicant Photo (optional)</label>
            <div class="logo-uploader" style="margin-bottom:16px;">
              <div class="logo-preview" id="photoPreview" style="border-radius:50%;">
                ${client?.photo ? `<img src="${client.photo}" />` : `<span class="small text-muted">No photo</span>`}
              </div>
              <div>
                <input type="file" id="photoInput" accept="image/*" />
                <div class="field-hint" style="margin-top:6px;">A clear passport-style photo, if the client provided one.</div>
              </div>
            </div>
          </fieldset>

          <fieldset id="businessFields">
            <legend>3. Business Details</legend>
            <div class="field-row">
              <div>
                <label for="businessName">Business Name (if any)</label>
                <input type="text" id="businessName" value="${UI.escapeHtml(loan?.businessName)}" />
              </div>
              <div>
                <label for="businessNature">Nature of Applicant</label>
                <select id="businessNature">
                  ${["Business Owner", "Self-Employed"].map((n) => `<option ${loan?.businessNature === n ? "selected" : ""}>${n}</option>`).join("")}
                </select>
              </div>
            </div>
            <div class="field-row">
              <div>
                <label for="businessAddress">Business Address</label>
                <input type="text" id="businessAddress" value="${UI.escapeHtml(loan?.businessAddress)}" />
              </div>
              <div>
                <label for="avgMonthlyIncome">Average Monthly Income (USD)</label>
                <input type="number" step="0.01" id="avgMonthlyIncome" value="${loan?.avgMonthlyIncome ?? ""}" />
              </div>
            </div>
          </fieldset>

          <fieldset id="employeeFields">
            <legend>3. Salary Employment Details</legend>
            <div class="field-row">
              <div>
                <label for="companyName">Company / Organization Name</label>
                <input type="text" id="companyName" value="${UI.escapeHtml(loan?.companyName)}" />
              </div>
              <div>
                <label for="jobTitle">Job Title / Position</label>
                <input type="text" id="jobTitle" value="${UI.escapeHtml(loan?.jobTitle)}" />
              </div>
            </div>
            <div class="field-row">
              <div>
                <label for="workAddress">Work Address</label>
                <input type="text" id="workAddress" value="${UI.escapeHtml(loan?.workAddress)}" />
              </div>
              <div>
                <label for="employmentStart">Employment Start Date</label>
                <input type="date" id="employmentStart" value="${loan?.employmentStart || ""}" />
              </div>
            </div>
            <div class="field-row">
              <div>
                <label for="salaryMethod">Salary Payment Method</label>
                <select id="salaryMethod">
                  ${["Bank", "Mobile Money", "Cash"].map((m) => `<option ${loan?.salaryMethod === m ? "selected" : ""}>${m}</option>`).join("")}
                </select>
              </div>
              <div>
                <label for="monthlySalary">Monthly Salary (USD)</label>
                <input type="number" step="0.01" id="monthlySalary" value="${loan?.monthlySalary ?? ""}" />
              </div>
            </div>
          </fieldset>

          <fieldset>
            <legend>4. Loan Details</legend>
            <label for="loanDescription">Description / Purpose of Loan</label>
            <input type="text" id="loanDescription" value="${UI.escapeHtml(loan?.loanDescription)}" placeholder="e.g. Working capital for business restock" />
            <div class="field-row-3">
              <div>
                <label for="amountRequested">Amount Requested / Received (USD)</label>
                <input type="number" step="0.01" id="amountRequested" required value="${loan?.amountRequested ?? ""}" />
              </div>
              <div>
                <label for="interestPercent">Loan Interest (%)</label>
                <input type="number" step="0.01" id="interestPercent" value="${loan?.interestPercent ?? settings.defaultInterestPercent}" />
              </div>
              <div>
                <label for="processingFee">Bank Processing Fee (USD)</label>
                <input type="number" step="0.01" id="processingFee" value="${loan?.processingFee ?? settings.defaultProcessingFee}" />
              </div>
            </div>
            <div class="field-row-3">
              <div>
                <label for="totalToPay">Total Amount to be Paid (USD)</label>
                <input type="number" step="0.01" id="totalToPay" value="${loan?.totalToPay ?? ""}" />
              </div>
              <div>
                <label for="repaymentPeriod">Repayment Period</label>
                <select id="repaymentPeriod">
                  ${["1 Month", "2 Months", "3 Months", "6 Months", "12 Months"].map((p) => `<option ${loan?.repaymentPeriod === p ? "selected" : ""}>${p}</option>`).join("")}
                </select>
              </div>
              <div>
                <label for="paymentStart">Payment Begins On</label>
                <input type="date" id="paymentStart" value="${loan?.paymentStart || ""}" />
              </div>
            </div>
            <button type="button" class="btn btn-outline btn-sm" id="recalcBtn">Recalculate Total</button>
          </fieldset>

          <fieldset>
            <legend>5. Guarantor</legend>
            <div class="field-row-3">
              <div>
                <label for="guarantorName">Guarantor Full Name</label>
                <input type="text" id="guarantorName" value="${UI.escapeHtml(loan?.guarantorName)}" />
              </div>
              <div>
                <label for="guarantorPhone">Guarantor Phone</label>
                <input type="text" id="guarantorPhone" value="${UI.escapeHtml(loan?.guarantorPhone)}" />
              </div>
              <div>
                <label for="guarantorAddress">Guarantor Address</label>
                <input type="text" id="guarantorAddress" value="${UI.escapeHtml(loan?.guarantorAddress)}" />
              </div>
            </div>
          </fieldset>

          <fieldset>
            <legend>6. Collateral</legend>
            <div class="check-group">
              <label><input type="checkbox" id="hasCollateral" ${collateral ? "checked" : ""}/> This loan is secured with collateral (Loan Collateral Agreement)</label>
            </div>
            <div id="collateralFields" class="${collateral ? "" : "hidden"}">
              <div class="field-row">
                <div>
                  <label for="collateralType">Type of Collateral</label>
                  <select id="collateralType">
                    ${["Vehicle", "Gold", "Land / Property", "Other"].map((t) => `<option ${collateral?.collateralType === t ? "selected" : ""}>${t}</option>`).join("")}
                  </select>
                </div>
                <div>
                  <label for="estimatedValue">Estimated Value (USD)</label>
                  <input type="number" step="0.01" id="estimatedValue" value="${collateral?.estimatedValue ?? ""}" />
                </div>
              </div>
              <div class="field-row">
                <div>
                  <label for="vehicleMake">Vehicle Make (if applicable)</label>
                  <input type="text" id="vehicleMake" value="${UI.escapeHtml(collateral?.vehicleMake)}" />
                </div>
                <div>
                  <label for="vehicleSerial">Vehicle Serial No.</label>
                  <input type="text" id="vehicleSerial" value="${UI.escapeHtml(collateral?.vehicleSerial)}" />
                </div>
              </div>
              <label for="collateralDescription">Description (vehicle / gold / other item pledged)</label>
              <textarea id="collateralDescription">${UI.escapeHtml(collateral?.description)}</textarea>
            </div>
          </fieldset>

          <fieldset>
            <legend>7. Notes</legend>
            <textarea id="comment" placeholder="Internal notes or management comment">${UI.escapeHtml(loan?.comment)}</textarea>
          </fieldset>

          <div class="flex-between">
            <a href="#applications" class="btn btn-outline">Cancel</a>
            <button type="submit" class="btn btn-primary">${isEdit ? "Save Changes" : "Save Application"}</button>
          </div>
        </form>
      </div>
    `;

    pendingPhoto = undefined;
    toggleTypeFields();
    document.querySelectorAll('input[name="applicantType"]').forEach((r) => r.addEventListener("change", toggleTypeFields));
    document.getElementById("hasCollateral").addEventListener("change", (e) => {
      document.getElementById("collateralFields").classList.toggle("hidden", !e.target.checked);
    });
    document.getElementById("recalcBtn").addEventListener("click", recalcTotal);
    document.getElementById("photoInput").addEventListener("change", async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      try {
        pendingPhoto = await UI.fileToResizedDataUrl(file, 300, 0.75);
        document.getElementById("photoPreview").innerHTML = `<img src="${pendingPhoto}" />`;
      } catch (err) {
        UI.toast(err.message, "error");
      }
    });
    document.getElementById("appForm").addEventListener("submit", (e) => {
      e.preventDefault();
      save(editId);
    });
  }

  let pendingPhoto;

  function toggleTypeFields() {
    const type = document.querySelector('input[name="applicantType"]:checked').value;
    document.getElementById("businessFields").classList.toggle("hidden", type !== "business");
    document.getElementById("employeeFields").classList.toggle("hidden", type !== "employee");
  }

  function recalcTotal() {
    const amount = parseFloat(document.getElementById("amountRequested").value) || 0;
    const interest = parseFloat(document.getElementById("interestPercent").value) || 0;
    const fee = parseFloat(document.getElementById("processingFee").value) || 0;
    const total = amount + amount * (interest / 100) + fee;
    document.getElementById("totalToPay").value = total.toFixed(2);
  }

  function save(editId) {
    const type = document.querySelector('input[name="applicantType"]:checked').value;
    const user = Auth.currentUser();
    const now = new Date().toISOString();

    const clientData = {
      fullName: val("fullName"),
      gender: val("gender"),
      dob: val("dob"),
      maritalStatus: val("maritalStatus"),
      idType: val("idType"),
      idNumber: val("idNumber"),
      phone: val("phone"),
      address: val("address"),
      applicantType: type,
    };
    if (pendingPhoto) clientData.photo = pendingPhoto;

    let clientId;
    if (editId) {
      const loan = DB.getById("loans", editId);
      clientId = loan.clientId;
      DB.update("clients", clientId, clientData);
    } else {
      const id = DB.nextId("clients");
      clientId = id;
      DB.insert("clients", { id, ...clientData, createdAt: now });
    }

    const amountRequested = parseFloat(val("amountRequested")) || 0;
    if (!amountRequested) {
      UI.toast("Please enter the amount requested.", "error");
      return;
    }
    if (!val("totalToPay")) recalcTotal();

    const loanData = {
      clientId,
      applicantType: type,
      businessName: val("businessName"),
      businessNature: val("businessNature"),
      businessAddress: val("businessAddress"),
      avgMonthlyIncome: val("avgMonthlyIncome"),
      companyName: val("companyName"),
      jobTitle: val("jobTitle"),
      workAddress: val("workAddress"),
      employmentStart: val("employmentStart"),
      salaryMethod: val("salaryMethod"),
      monthlySalary: val("monthlySalary"),
      loanDescription: val("loanDescription"),
      amountRequested,
      interestPercent: parseFloat(val("interestPercent")) || 0,
      processingFee: parseFloat(val("processingFee")) || 0,
      totalToPay: parseFloat(val("totalToPay")) || 0,
      repaymentPeriod: val("repaymentPeriod"),
      paymentStart: val("paymentStart"),
      guarantorName: val("guarantorName"),
      guarantorPhone: val("guarantorPhone"),
      guarantorAddress: val("guarantorAddress"),
      comment: val("comment"),
    };

    let loanId;
    if (editId) {
      loanId = editId;
      DB.update("loans", editId, loanData);
      DB.logAudit({ userId: user.id, username: user.username, action: "Edit Application", details: `Updated ${DB.getById("loans", editId).refCode}` });
    } else {
      const id = DB.nextId("loans");
      loanId = id;
      const refCode = DB.refCode(type === "business" ? "BUS" : "EMP", id);
      DB.insert("loans", {
        id,
        refCode,
        status: "Pending",
        createdBy: user.id,
        createdByName: user.fullName,
        createdAt: now,
        updatedAt: now,
        ...loanData,
      });
      DB.logAudit({ userId: user.id, username: user.username, action: "New Application", details: `Created ${refCode} for ${clientData.fullName}` });
    }

    // Collateral
    const hasCollateral = document.getElementById("hasCollateral").checked;
    const existingCollateral = DB.all("collateral").find((c) => c.loanId === loanId);
    if (hasCollateral) {
      const collateralData = {
        loanId,
        collateralType: val("collateralType"),
        estimatedValue: val("estimatedValue"),
        vehicleMake: val("vehicleMake"),
        vehicleSerial: val("vehicleSerial"),
        description: val("collateralDescription"),
      };
      if (existingCollateral) {
        DB.update("collateral", existingCollateral.id, collateralData);
      } else {
        const cid = DB.nextId("collateral");
        DB.insert("collateral", { id: cid, refCode: DB.refCode("COL", cid), createdAt: now, ...collateralData });
      }
    } else if (existingCollateral) {
      DB.remove("collateral", existingCollateral.id);
    }

    UI.toast(editId ? "Application updated." : "Application saved.", "success");
    window.location.hash = "#applications";
  }

  function val(id) {
    const el = document.getElementById(id);
    return el ? el.value.trim() : "";
  }

  // ---------------------------------------------------------------
  // LIST / RECORDS
  // ---------------------------------------------------------------
  function renderList() {
    const root = document.getElementById("viewRoot");
    root.innerHTML = `
      <div class="ledger-rule"></div>
      <div class="panel">
        <div class="panel-head">
          <div>
            <h2>Loan Applications</h2>
            <div class="desc">All client forms entered into the system.</div>
          </div>
          <div class="row-actions">
            <button class="btn btn-outline btn-sm" onclick="Applications.exportExcel()">⬇ Excel</button>
            <a href="print-list.html?type=applications" target="_blank" class="btn btn-outline btn-sm">🖨 Print List</a>
            <a href="#new-application" class="btn btn-accent btn-sm">＋ New Application</a>
          </div>
        </div>

        <div class="filters-row">
          <input type="text" id="searchBox" class="search-input" placeholder="Search by name or reference…" />
          <select id="typeFilter">
            <option value="">All Types</option>
            <option value="business">Business</option>
            <option value="employee">Salary Employee</option>
          </select>
          <select id="statusFilter">
            <option value="">All Statuses</option>
            ${STATUSES.map((s) => `<option value="${s}">${s}</option>`).join("")}
          </select>
        </div>

        <div id="tableHolder"></div>
      </div>
    `;

    document.getElementById("searchBox").addEventListener("input", renderTable);
    document.getElementById("typeFilter").addEventListener("change", renderTable);
    document.getElementById("statusFilter").addEventListener("change", renderTable);
    renderTable();
  }

  function renderTable() {
    const q = (document.getElementById("searchBox")?.value || "").toLowerCase();
    const typeF = document.getElementById("typeFilter")?.value || "";
    const statusF = document.getElementById("statusFilter")?.value || "";

    let loans = [...DB.all("loans")].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    loans = loans.filter((l) => {
      const client = DB.getById("clients", l.clientId);
      const name = client ? client.fullName.toLowerCase() : "";
      const matchesQ = !q || name.includes(q) || l.refCode.toLowerCase().includes(q);
      const matchesType = !typeF || l.applicantType === typeF;
      const matchesStatus = !statusF || l.status === statusF;
      return matchesQ && matchesType && matchesStatus;
    });

    const holder = document.getElementById("tableHolder");
    if (!loans.length) {
      holder.innerHTML = `<div class="empty-state"><div class="ic">▤</div><p>No applications match your filters.</p></div>`;
      return;
    }

    holder.innerHTML = `
      <div class="table-wrap">
        <table>
          <thead>
            <tr><th>Reference</th><th>Client</th><th>Type</th><th>Amount</th><th>Balance</th><th>Status</th><th>Entered By</th><th>Date</th><th></th></tr>
          </thead>
          <tbody>
            ${loans.map((l) => {
              const client = DB.getById("clients", l.clientId);
              const balance = Payments.balance(l.id);
              return `<tr>
                <td class="ref-code">${l.refCode}</td>
                <td>
                  <div style="display:flex; align-items:center; gap:8px;">
                    ${UI.avatarHtml(client?.fullName, client?.photo, 28)}
                    <span>${UI.escapeHtml(client ? client.fullName : "—")}</span>
                  </div>
                </td>
                <td>${l.applicantType === "business" ? "Business" : "Salary Employee"}</td>
                <td>${UI.money(l.amountRequested)}</td>
                <td>${balance > 0 ? UI.money(balance) : '<span class="text-success small">Paid</span>'}</td>
                <td>${statusPill(l.status)}</td>
                <td class="small text-muted">${UI.escapeHtml(l.createdByName)}</td>
                <td class="small text-muted">${UI.dateFmt(l.createdAt)}</td>
                <td>
                  <div class="row-actions">
                    <button class="btn btn-ghost btn-sm" onclick="Applications.view(${l.id})">View</button>
                    <button class="btn btn-ghost btn-sm" onclick="Applications.edit(${l.id})">Edit</button>
                    <button class="btn btn-ghost btn-sm" onclick="Applications.remove(${l.id})">Delete</button>
                  </div>
                </td>
              </tr>`;
            }).join("")}
          </tbody>
        </table>
      </div>`;
  }

  function exportExcel() {
    const loans = [...DB.all("loans")].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    const rows = loans.map((l) => {
      const client = DB.getById("clients", l.clientId);
      return {
        Reference: l.refCode,
        Client: client?.fullName || "",
        Phone: client?.phone || "",
        Type: l.applicantType === "business" ? "Business" : "Salary Employee",
        "Amount Requested": l.amountRequested,
        "Total To Pay": l.totalToPay,
        "Amount Paid": Payments.totalPaid(l.id),
        Balance: Payments.balance(l.id),
        Status: l.status,
        "Repayment Period": l.repaymentPeriod || "",
        "Entered By": l.createdByName,
        "Date Entered": UI.dateFmt(l.createdAt),
      };
    });
    UI.exportExcel(`applications-${new Date().toISOString().slice(0, 10)}.xlsx`, "Applications", rows);
  }

  function edit(id) {
    window.location.hash = "#new-application";
    // Slight delay so the hash route renders the base form first, then swap to edit mode.
    setTimeout(() => renderNew(id), 0);
  }

  function view(id) {
    const loan = DB.getById("loans", id);
    const client = DB.getById("clients", loan.clientId);
    const collateral = DB.all("collateral").find((c) => c.loanId === id);
    const paid = Payments.totalPaid(id);
    const balance = Payments.balance(id);

    UI.openModal(`
      <div class="flex-between">
        <div style="display:flex; align-items:center; gap:12px;">
          ${UI.avatarHtml(client?.fullName, client?.photo, 44)}
          <div>
            <h3 style="margin-bottom:0;">${loan.refCode}</h3>
            <p class="small" style="margin:0;">${UI.escapeHtml(client?.fullName)}</p>
          </div>
        </div>
        ${statusPill(loan.status)}
      </div>
      <p class="small">Entered by ${UI.escapeHtml(loan.createdByName)} on ${UI.dateTimeFmt(loan.createdAt)}</p>

      <div class="field-row" style="margin-top:14px;">
        <div><label class="small">Phone</label><p style="color:var(--color-ink)">${UI.escapeHtml(client?.phone) || "—"}</p></div>
        <div><label class="small">Type</label><p style="color:var(--color-ink)">${loan.applicantType === "business" ? "Business / Self-Employed" : "Salary Employee"}</p></div>
      </div>
      <div class="field-row">
        <div><label class="small">Amount Requested</label><p style="color:var(--color-ink)">${UI.money(loan.amountRequested)}</p></div>
        <div><label class="small">Total to Pay</label><p style="color:var(--color-ink)">${UI.money(loan.totalToPay)}</p></div>
      </div>
      <div class="field-row">
        <div><label class="small">Amount Paid</label><p class="text-success" style="font-weight:600;">${UI.money(paid)}</p></div>
        <div><label class="small">Balance Remaining</label><p style="font-weight:600; color:${balance > 0 ? "var(--color-danger)" : "var(--color-success)"};">${UI.money(balance)}</p></div>
      </div>
      ${collateral ? `<div><label class="small">Collateral</label><p style="color:var(--color-ink)">${UI.escapeHtml(collateral.collateralType)} — ${UI.money(collateral.estimatedValue)}</p></div>` : ""}
      ${loan.comment ? `<div><label class="small">Notes</label><p style="color:var(--color-ink)">${UI.escapeHtml(loan.comment)}</p></div>` : ""}

      <fieldset style="margin-top:10px;">
        <legend>Update Status</legend>
        <div class="radio-group">
          ${STATUSES.map((s) => `<label><input type="radio" name="statusChoice" value="${s}" ${loan.status === s ? "checked" : ""}/> ${s}</label>`).join("")}
        </div>
      </fieldset>

      <div class="modal-close-row" style="justify-content:space-between;">
        <button class="btn btn-accent btn-sm" onclick="Payments.openRecordForm(${loan.id})">＋ Record Payment</button>
        <div style="display:flex; gap:10px;">
          <a href="print.html?id=${loan.id}" target="_blank" class="btn btn-outline btn-sm">🖨 Print</a>
          <button class="btn btn-outline btn-sm" onclick="UI.closeModal()">Close</button>
          <button class="btn btn-primary btn-sm" onclick="Applications.applyStatus(${loan.id})">Save Status</button>
        </div>
      </div>
    `);
  }

  function applyStatus(id) {
    const choice = document.querySelector('input[name="statusChoice"]:checked');
    if (!choice) return;
    const loan = DB.getById("loans", id);
    if (choice.value === loan.status) {
      UI.closeModal();
      return;
    }
    DB.update("loans", id, { status: choice.value });
    const user = Auth.currentUser();
    DB.logAudit({
      userId: user.id,
      username: user.username,
      action: "Status Change",
      details: `${loan.refCode}: ${loan.status} → ${choice.value}`,
    });
    UI.closeModal();
    UI.toast(`Status updated to ${choice.value}.`, "success");
    renderTable();
  }

  function remove(id) {
    const loan = DB.getById("loans", id);
    if (!UI.confirmAction(`Delete application ${loan.refCode}? This cannot be undone.`)) return;
    DB.remove("loans", id);
    const linkedCollateral = DB.all("collateral").find((c) => c.loanId === id);
    if (linkedCollateral) DB.remove("collateral", linkedCollateral.id);
    const user = Auth.currentUser();
    DB.logAudit({ userId: user.id, username: user.username, action: "Delete Application", details: `Deleted ${loan.refCode}` });
    UI.toast("Application deleted.", "info");
    renderTable();
  }

  return { renderNew, renderList, view, edit, remove, applyStatus, statusPill, exportExcel };
})();
