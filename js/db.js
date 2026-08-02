/* ============================================================
   db.js — localStorage "database" layer
   Every collection is stored as a JSON array under its own key.
   All reads/writes go through the DB helper so the storage
   engine can be swapped later (e.g. for a real backend) without
   touching the rest of the app.
   ============================================================ */

const DB = (() => {
  const PREFIX = "mjflbc_";

  const KEYS = {
    users: PREFIX + "users",
    clients: PREFIX + "clients",
    loans: PREFIX + "loans",
    collateral: PREFIX + "collateral",
    payments: PREFIX + "payments",
    messages: PREFIX + "messages",
    payroll: PREFIX + "payroll",
    budget: PREFIX + "budget",
    audit: PREFIX + "audit_log",
    settings: PREFIX + "settings",
    session: PREFIX + "session",
    counters: PREFIX + "counters",
    seeded: PREFIX + "seeded_v1",
  };

  function read(key) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      console.error("DB read error for", key, e);
      return [];
    }
  }

  function write(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  }

  function nextId(counterName) {
    const counters = JSON.parse(localStorage.getItem(KEYS.counters) || "{}");
    counters[counterName] = (counters[counterName] || 0) + 1;
    localStorage.setItem(KEYS.counters, JSON.stringify(counters));
    return counters[counterName];
  }

  function refCode(prefix, num) {
    return `${prefix}-${String(num).padStart(6, "0")}`;
  }

  // ---- Generic collection helpers -------------------------------------
  function all(collection) {
    return read(KEYS[collection]);
  }

  function getById(collection, id) {
    return all(collection).find((r) => r.id === id) || null;
  }

  function insert(collection, record) {
    const rows = all(collection);
    rows.push(record);
    write(KEYS[collection], rows);
    return record;
  }

  function update(collection, id, patch) {
    const rows = all(collection);
    const idx = rows.findIndex((r) => r.id === id);
    if (idx === -1) return null;
    rows[idx] = { ...rows[idx], ...patch, updatedAt: new Date().toISOString() };
    write(KEYS[collection], rows);
    return rows[idx];
  }

  function remove(collection, id) {
    const rows = all(collection).filter((r) => r.id !== id);
    write(KEYS[collection], rows);
  }

  // ---- Settings (single object, not a collection) ----------------------
  function getSettings() {
    const raw = localStorage.getItem(KEYS.settings);
    return raw ? JSON.parse(raw) : defaultSettings();
  }

  function saveSettings(patch) {
    const current = getSettings();
    const merged = { ...current, ...patch };
    localStorage.setItem(KEYS.settings, JSON.stringify(merged));
    return merged;
  }

  function defaultSettings() {
    return {
      companyName: "Ma Janet Financial Loan Business Corporation",
      shortName: "MJFLBC",
      tagline: "Loan & Collateral Records System",
      address: "Russel Avenue & 12th Street, Sinkor (Landside), Montserrado County, Republic of Liberia",
      phones: "0887-453-538 / 0881-112-840 / 0777-77-3770",
      email: "majanetfinancialloan@gmail.com",
      logo: null, // base64 data URL
      primaryColor: "#10453B",
      accentColor: "#C89B3C",
      mode: "light",
      defaultInterestPercent: 15,
      defaultProcessingFee: 5,
    };
  }

  // ---- Session -----------------------------------------------------------
  function getSession() {
    const raw = sessionStorage.getItem(KEYS.session);
    return raw ? JSON.parse(raw) : null;
  }

  function setSession(session) {
    sessionStorage.setItem(KEYS.session, JSON.stringify(session));
  }

  function clearSession() {
    sessionStorage.removeItem(KEYS.session);
  }

  // ---- Audit log -----------------------------------------------------------
  function logAudit({ userId, username, action, details, success }) {
    insert("audit", {
      id: nextId("audit"),
      userId: userId || null,
      username: username || "unknown",
      action,
      details: details || "",
      success: success !== false,
      timestamp: new Date().toISOString(),
    });
  }

  // ---- Seed data (runs once) ------------------------------------------
  async function seedIfNeeded() {
    if (localStorage.getItem(KEYS.seeded)) return;

    // Default settings
    if (!localStorage.getItem(KEYS.settings)) {
      localStorage.setItem(KEYS.settings, JSON.stringify(defaultSettings()));
    }

    // Default administrator account.
    // Credentials are documented in README.md — NOT shown in the UI.
    const defaultPasswordHash = await MJCrypto.hashPassword("Admin@2026");
    insert("users", {
      id: nextId("users"),
      username: "admin",
      passwordHash: defaultPasswordHash,
      fullName: "System Administrator",
      role: "Administrator",
      status: "Active",
      mustChangePassword: true,
      createdAt: new Date().toISOString(),
      lastLogin: null,
    });

    localStorage.setItem(KEYS.seeded, "1");
  }

  return {
    KEYS,
    all,
    getById,
    insert,
    update,
    remove,
    nextId,
    refCode,
    getSettings,
    saveSettings,
    defaultSettings,
    getSession,
    setSession,
    clearSession,
    logAudit,
    seedIfNeeded,
  };
})();
