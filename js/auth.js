/* ============================================================
   auth.js — login / logout / session guard / user management
   ============================================================ */

const Auth = (() => {
  async function login(username, password) {
    const users = DB.all("users");
    const user = users.find(
      (u) => u.username.toLowerCase() === username.trim().toLowerCase()
    );

    if (!user) {
      DB.logAudit({
        username,
        action: "Login",
        details: "No such user account",
        success: false,
      });
      return { ok: false, message: "Incorrect username or password." };
    }

    if (user.status === "Disabled") {
      DB.logAudit({
        userId: user.id,
        username: user.username,
        action: "Login",
        details: "Account is disabled",
        success: false,
      });
      return {
        ok: false,
        message: "This account has been disabled. Contact your administrator.",
      };
    }

    const valid = await MJCrypto.verifyPassword(password, user.passwordHash);
    if (!valid) {
      DB.logAudit({
        userId: user.id,
        username: user.username,
        action: "Login",
        details: "Incorrect password",
        success: false,
      });
      return { ok: false, message: "Incorrect username or password." };
    }

    DB.update("users", user.id, { lastLogin: new Date().toISOString() });
    DB.setSession({
      userId: user.id,
      username: user.username,
      fullName: user.fullName,
      role: user.role,
      loginAt: new Date().toISOString(),
    });
    DB.logAudit({
      userId: user.id,
      username: user.username,
      action: "Login",
      details: "Signed in successfully",
      success: true,
    });

    return { ok: true, user };
  }

  function logout() {
    const session = DB.getSession();
    if (session) {
      DB.logAudit({
        userId: session.userId,
        username: session.username,
        action: "Logout",
        details: "Signed out",
        success: true,
      });
    }
    DB.clearSession();
    window.location.href = "index.html";
  }

  function currentUser() {
    const session = DB.getSession();
    if (!session) return null;
    return DB.getById("users", session.userId);
  }

  // Redirect to login if there is no active session; call at the top
  // of every protected page.
  function requireLogin() {
    const session = DB.getSession();
    if (!session) {
      window.location.href = "index.html";
      return null;
    }
    const user = DB.getById("users", session.userId);
    if (!user || user.status === "Disabled") {
      DB.clearSession();
      window.location.href = "index.html";
      return null;
    }
    return user;
  }

  function requireAdmin() {
    const user = requireLogin();
    if (user && user.role !== "Administrator") {
      alert("This section is only available to administrators.");
      window.location.href = "dashboard.html";
      return null;
    }
    return user;
  }

  async function changeOwnPassword(userId, currentPassword, newPassword) {
    const user = DB.getById("users", userId);
    if (!user) return { ok: false, message: "User not found." };
    const valid = await MJCrypto.verifyPassword(currentPassword, user.passwordHash);
    if (!valid) return { ok: false, message: "Current password is incorrect." };
    const hash = await MJCrypto.hashPassword(newPassword);
    DB.update("users", userId, { passwordHash: hash, mustChangePassword: false });
    DB.logAudit({
      userId: user.id,
      username: user.username,
      action: "Password Change",
      details: "User changed their own password",
      success: true,
    });
    return { ok: true };
  }

  return {
    login,
    logout,
    currentUser,
    requireLogin,
    requireAdmin,
    changeOwnPassword,
  };
})();
