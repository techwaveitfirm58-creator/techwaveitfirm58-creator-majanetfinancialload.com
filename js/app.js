/* ============================================================
   app.js — router / sidebar nav / page bootstrap
   ============================================================ */

(function () {
  const ROUTES = [
    { hash: "#dashboard", label: "Dashboard", icon: "◆", group: "Workspace", render: () => Dashboard.render() },
    { hash: "#new-application", label: "New Application", icon: "＋", group: "Workspace", render: () => Applications.renderNew() },
    { hash: "#applications", label: "Applications", icon: "▤", group: "Workspace", render: () => Applications.renderList() },
    { hash: "#clients", label: "Clients", icon: "☺", group: "Workspace", render: () => Clients.render() },
    { hash: "#collateral", label: "Collateral", icon: "▣", group: "Workspace", render: () => Collateral.render() },
    { hash: "#payments", label: "Payment History", icon: "$", group: "Workspace", render: () => Payments.render() },
    { hash: "#messages", label: "Messages", icon: "✉", group: "Workspace", render: () => Messages.render() },

    { hash: "#payroll", label: "Payroll", icon: "◈", group: "Finance", adminOnly: true, render: () => Payroll.render() },
    { hash: "#budget", label: "Budget & Finances", icon: "▲", group: "Finance", adminOnly: true, render: () => Budget.render() },

    { hash: "#users", label: "User Management", icon: "⚙", group: "Administration", adminOnly: true, render: () => Users.render() },
    { hash: "#audit", label: "Login & Audit Log", icon: "☰", group: "Administration", adminOnly: true, render: () => AuditView.render() },
    { hash: "#settings", label: "Branding & Theme", icon: "◐", group: "Administration", adminOnly: true, render: () => Settings.render() },
    { hash: "#backup", label: "Backup & Restore", icon: "⇅", group: "Administration", adminOnly: true, render: () => Backup.render() },

    { hash: "#profile", label: "My Profile", icon: "●", group: "Account", render: () => Profile.render() },
  ];

  let currentUser = null;

  function buildNav() {
    const nav = document.getElementById("sidebarNav");
    const groups = [...new Set(ROUTES.map((r) => r.group))];
    let html = "";
    groups.forEach((group) => {
      const items = ROUTES.filter((r) => r.group === group && (!r.adminOnly || currentUser.role === "Administrator"));
      if (!items.length) return;
      html += `<div class="nav-group"><div class="nav-label">${group}</div>`;
      items.forEach((r) => {
        html += `<a href="${r.hash}" class="nav-link" data-hash="${r.hash}"><span class="ic">${r.icon}</span>${r.label}</a>`;
      });
      html += `</div>`;
    });
    nav.innerHTML = html;
  }

  function setActiveNav(hash) {
    document.querySelectorAll(".nav-link").forEach((el) => {
      el.classList.toggle("active", el.dataset.hash === hash);
    });
  }

  function route() {
    let hash = window.location.hash || "#dashboard";
    let match = ROUTES.find((r) => r.hash === hash);
    if (!match) {
      hash = "#dashboard";
      match = ROUTES[0];
    }
    if (match.adminOnly && currentUser.role !== "Administrator") {
      window.location.hash = "#dashboard";
      return;
    }
    document.getElementById("topTitle").textContent = match.label;
    document.getElementById("topCrumb").textContent = match.group;
    setActiveNav(match.hash);
    match.render();
    Notify.renderBell();
  }

  function refreshSidebarAvatar() {
    const el = document.getElementById("userAvatar");
    if (!el || !currentUser) return;
    el.innerHTML = UI.avatarHtml(currentUser.fullName, currentUser.photo, 34);
  }

  function tickClock() {
    const el = document.getElementById("topClock");
    if (!el) return;
    el.textContent = new Date().toLocaleString("en-US", {
      weekday: "short", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit",
    });
  }

  async function boot() {
    await DB.seedIfNeeded();
    currentUser = Auth.requireLogin();
    if (!currentUser) return;

    UI.applyTheme();

    document.getElementById("userFullName").textContent = currentUser.fullName;
    document.getElementById("userRole").textContent = currentUser.role;
    refreshSidebarAvatar();

    buildNav();

    document.getElementById("logoutBtn").addEventListener("click", () => {
      if (UI.confirmAction("Sign out of the records system?")) Auth.logout();
    });

    window.addEventListener("hashchange", route);
    tickClock();
    setInterval(tickClock, 30000);
    Notify.init();
    route();

    if (currentUser.mustChangePassword) {
      UI.toast("Please set a new password from My Profile.", "info");
    }
  }

  function refreshCurrentUser() {
    currentUser = Auth.currentUser();
    refreshSidebarAvatar();
  }

  boot();

  window.App = { refreshCurrentUser };
})();
