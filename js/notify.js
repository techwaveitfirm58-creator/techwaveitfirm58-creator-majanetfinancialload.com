/* ============================================================
   notify.js — notification bell (due/overdue payments + unread
   broadcast messages) and the quick theme-color switcher
   ============================================================ */

const Notify = (() => {
  const DUE_SOON_DAYS = 5;
  const QUICK_PRESETS = [
    { primary: "#10453B", accent: "#C89B3C" },
    { primary: "#0B3D91", accent: "#E3B23C" },
    { primary: "#7A1F2B", accent: "#D8A24A" },
    { primary: "#1B3B5F", accent: "#4FA3A0" },
    { primary: "#2C2C2C", accent: "#C89B3C" },
    { primary: "#4A2E83", accent: "#E0A63A" },
  ];

  function parseMonths(periodLabel) {
    const n = parseInt((periodLabel || "").match(/\d+/)?.[0] || "0", 10);
    return n || 1;
  }

  function dueDateFor(loan) {
    if (!loan.paymentStart) return null;
    return UI.addMonths(loan.paymentStart, parseMonths(loan.repaymentPeriod));
  }

  function getDuePayments() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const loans = DB.all("loans").filter((l) => ["Active", "Approved", "Pending"].includes(l.status));
    const out = [];
    loans.forEach((loan) => {
      const balance = Payments.balance(loan.id);
      if (balance <= 0) return;
      const due = dueDateFor(loan);
      if (!due) return;
      const diff = UI.daysBetween(today, due);
      if (diff < 0) {
        out.push({ loan, due, diff, kind: "overdue" });
      } else if (diff <= DUE_SOON_DAYS) {
        out.push({ loan, due, diff, kind: "due-soon" });
      }
    });
    return out.sort((a, b) => a.diff - b.diff);
  }

  function getUnreadMessages() {
    const user = Auth.currentUser();
    if (!user) return [];
    return [...DB.all("messages")]
      .filter((m) => !(m.readBy || []).includes(user.id))
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }

  function renderBell() {
    const badge = document.getElementById("notifBadge");
    const list = document.getElementById("notifList");
    if (!badge || !list) return;

    const due = getDuePayments();
    const unread = getUnreadMessages();
    const total = due.length + unread.length;

    badge.textContent = total > 9 ? "9+" : total;
    badge.classList.toggle("hidden", total === 0);

    let html = "";
    unread.forEach((m) => {
      html += `<div class="notif-item" onclick="Notify.openMessage(${m.id})">
        <div class="t">✉ ${UI.escapeHtml(m.subject)}</div>
        <div class="d">From ${UI.escapeHtml(m.sentByName)} · ${UI.dateTimeFmt(m.createdAt)}</div>
      </div>`;
    });
    due.forEach((d) => {
      const client = DB.getById("clients", d.loan.clientId);
      const label = d.kind === "overdue" ? `Overdue by ${Math.abs(d.diff)} day(s)` : d.diff === 0 ? "Due today" : `Due in ${d.diff} day(s)`;
      html += `<div class="notif-item ${d.kind}" onclick="Applications.view(${d.loan.id})">
        <div class="t">${d.loan.refCode} — ${UI.escapeHtml(client?.fullName) || "Client"}</div>
        <div class="d">${label} · Balance ${UI.money(Payments.balance(d.loan.id))}</div>
      </div>`;
    });

    list.innerHTML = html || `<div class="notif-empty">You're all caught up — no messages or due payments.</div>`;
  }

  function openMessage(id) {
    Messages.markRead(id);
    document.getElementById("notifDropdown").classList.remove("show");
    window.location.hash = "#messages";
  }

  function toggleDropdown() {
    document.getElementById("notifDropdown").classList.toggle("show");
    document.getElementById("themePopover")?.classList.remove("show");
  }

  function toggleThemePopover() {
    const pop = document.getElementById("themePopover");
    if (!pop) return;
    if (!pop.dataset.built) {
      const row = document.getElementById("quickSwatchRow");
      row.innerHTML = QUICK_PRESETS.map((p) => `
        <div class="swatch" style="background:linear-gradient(135deg, ${p.primary} 50%, ${p.accent} 50%)"
             onclick="Notify.applyQuickTheme('${p.primary}','${p.accent}')"></div>
      `).join("");
      pop.dataset.built = "1";
    }
    pop.classList.toggle("show");
    document.getElementById("notifDropdown")?.classList.remove("show");
  }

  function applyQuickTheme(primary, accent) {
    DB.saveSettings({ primaryColor: primary, accentColor: accent });
    UI.applyTheme();
    document.getElementById("themePopover").classList.remove("show");
    UI.toast("Theme colors updated.", "success");
  }

  function init() {
    renderBell();
    document.getElementById("notifBell")?.addEventListener("click", (e) => { e.stopPropagation(); toggleDropdown(); });
    document.getElementById("themeBtn")?.addEventListener("click", (e) => { e.stopPropagation(); toggleThemePopover(); });
    document.addEventListener("click", () => {
      document.getElementById("notifDropdown")?.classList.remove("show");
      document.getElementById("themePopover")?.classList.remove("show");
    });
    setInterval(renderBell, 60000);
  }

  return { init, renderBell, getDuePayments, getUnreadMessages, dueDateFor, openMessage, applyQuickTheme };
})();
