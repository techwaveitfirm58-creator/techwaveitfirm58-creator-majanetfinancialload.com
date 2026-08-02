/* ============================================================
   users.js — user management (Administrator only)
   Create staff accounts, assign roles, enable/disable access,
   reset passwords. Every action is written to the audit log.
   ============================================================ */

const Users = (() => {
  function render() {
    const root = document.getElementById("viewRoot");
    root.innerHTML = `
      <div class="ledger-rule"></div>
      <div class="panel">
        <div class="panel-head">
          <div>
            <h2>User Management</h2>
            <div class="desc">Staff accounts that can sign in to this system.</div>
          </div>
          <div class="row-actions">
            <button class="btn btn-outline btn-sm" onclick="Users.exportExcel()">⬇ Excel</button>
            <a href="print-list.html?type=users" target="_blank" class="btn btn-outline btn-sm">🖨 Print List</a>
            <button class="btn btn-accent btn-sm" onclick="Users.openForm()">＋ Add User</button>
          </div>
        </div>
        <div id="userTableHolder"></div>
      </div>
    `;
    renderTable();
  }

  function renderTable() {
    const users = [...DB.all("users")].sort((a, b) => a.username.localeCompare(b.username));
    const me = Auth.currentUser();
    const holder = document.getElementById("userTableHolder");
    holder.innerHTML = `
      <div class="table-wrap">
        <table>
          <thead><tr><th></th><th>Username</th><th>Full Name</th><th>Role</th><th>Status</th><th>Last Login</th><th></th></tr></thead>
          <tbody>
            ${users.map((u) => `
              <tr>
                <td>${UI.avatarHtml(u.fullName, u.photo, 30)}</td>
                <td class="mono">${UI.escapeHtml(u.username)}</td>
                <td>${UI.escapeHtml(u.fullName)}</td>
                <td>${UI.escapeHtml(u.role)}</td>
                <td><span class="pill ${u.status === "Active" ? "pill-enabled" : "pill-disabled"}">${u.status}</span></td>
                <td class="small text-muted">${UI.dateTimeFmt(u.lastLogin)}</td>
                <td>
                  <div class="row-actions">
                    <button class="btn btn-ghost btn-sm" onclick="Users.openForm(${u.id})">Edit</button>
                    <button class="btn btn-ghost btn-sm" onclick="Users.resetPassword(${u.id})">Reset Password</button>
                    ${u.id === me.id
                      ? `<span class="small text-muted" style="padding:6px 4px;">(you)</span>`
                      : `<button class="btn btn-ghost btn-sm" onclick="Users.toggleStatus(${u.id})">${u.status === "Active" ? "Disable" : "Enable"}</button>
                         <button class="btn btn-ghost btn-sm" onclick="Users.remove(${u.id})">Delete</button>`
                    }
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
    const user = isEdit ? DB.getById("users", editId) : null;

    UI.openModal(`
      <h3>${isEdit ? "Edit User" : "Add User"}</h3>
      <p class="small">${isEdit ? "Update this staff member's account details." : "The password is set here and never shown on the sign-in page."}</p>
      <form id="userForm" style="margin-top:14px;">
        <label for="uPhotoInput">Profile Photo (optional)</label>
        <div class="logo-uploader" style="margin-bottom:16px;">
          <div class="logo-preview" id="uPhotoPreview" style="border-radius:50%;">
            ${user?.photo ? `<img src="${user.photo}" />` : `<span class="small text-muted">No photo</span>`}
          </div>
          <input type="file" id="uPhotoInput" accept="image/*" />
        </div>

        <label for="uFullName">Full Name</label>
        <input type="text" id="uFullName" required value="${UI.escapeHtml(user?.fullName)}" />

        <label for="uUsername">Username</label>
        <input type="text" id="uUsername" required value="${UI.escapeHtml(user?.username)}" ${isEdit ? "" : ""} />

        <label for="uRole">Role</label>
        <select id="uRole">
          <option value="Administrator" ${user?.role === "Administrator" ? "selected" : ""}>Administrator — full access</option>
          <option value="Loan Officer" ${user?.role === "Loan Officer" ? "selected" : ""}>Loan Officer — applications &amp; clients</option>
          <option value="Staff" ${!user || user.role === "Staff" ? "selected" : ""}>Staff — data entry only</option>
        </select>

        ${!isEdit ? `
          <label for="uPassword">Temporary Password</label>
          <input type="text" id="uPassword" required minlength="6" placeholder="Give this to the user privately" />
          <div class="field-hint">Share this password with the staff member directly — it is never displayed on the login screen.</div>
        ` : ""}

        <div class="modal-close-row">
          <button type="button" class="btn btn-outline btn-sm" onclick="UI.closeModal()">Cancel</button>
          <button type="submit" class="btn btn-primary btn-sm">${isEdit ? "Save Changes" : "Create User"}</button>
        </div>
      </form>
    `);

    let pendingPhoto;
    document.getElementById("uPhotoInput").addEventListener("change", async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      try {
        pendingPhoto = await UI.fileToResizedDataUrl(file, 260, 0.75);
        document.getElementById("uPhotoPreview").innerHTML = `<img src="${pendingPhoto}" />`;
      } catch (err) {
        UI.toast(err.message, "error");
      }
    });

    document.getElementById("userForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      await saveUser(editId, () => pendingPhoto);
    });
  }

  async function saveUser(editId, getPendingPhoto) {
    const fullName = document.getElementById("uFullName").value.trim();
    const username = document.getElementById("uUsername").value.trim();
    const role = document.getElementById("uRole").value;
    const me = Auth.currentUser();

    if (!fullName || !username) {
      UI.toast("Full name and username are required.", "error");
      return;
    }

    const duplicate = DB.all("users").find(
      (u) => u.username.toLowerCase() === username.toLowerCase() && u.id !== editId
    );
    if (duplicate) {
      UI.toast("That username is already taken.", "error");
      return;
    }

    const pendingPhoto = getPendingPhoto ? getPendingPhoto() : undefined;

    if (editId) {
      const patch = { fullName, username, role };
      if (pendingPhoto) patch.photo = pendingPhoto;
      DB.update("users", editId, patch);
      DB.logAudit({ userId: me.id, username: me.username, action: "Edit User", details: `Updated account "${username}"` });
      UI.toast("User updated.", "success");
      if (editId === me.id) window.App?.refreshCurrentUser();
    } else {
      const password = document.getElementById("uPassword").value;
      if (password.length < 6) {
        UI.toast("Password must be at least 6 characters.", "error");
        return;
      }
      const hash = await MJCrypto.hashPassword(password);
      const id = DB.nextId("users");
      DB.insert("users", {
        id,
        username,
        fullName,
        role,
        status: "Active",
        photo: pendingPhoto || null,
        passwordHash: hash,
        mustChangePassword: true,
        createdAt: new Date().toISOString(),
        lastLogin: null,
      });
      DB.logAudit({ userId: me.id, username: me.username, action: "Create User", details: `Created account "${username}" (${role})` });
      UI.toast("User created.", "success");
    }

    UI.closeModal();
    renderTable();
  }

  function exportExcel() {
    const users = [...DB.all("users")].sort((a, b) => a.username.localeCompare(b.username));
    const rows = users.map((u) => ({
      Username: u.username,
      "Full Name": u.fullName,
      Role: u.role,
      Status: u.status,
      "Last Login": UI.dateTimeFmt(u.lastLogin),
      "Created": UI.dateFmt(u.createdAt),
    }));
    UI.exportExcel(`users-${new Date().toISOString().slice(0, 10)}.xlsx`, "Users", rows);
  }

  function toggleStatus(id) {
    const user = DB.getById("users", id);
    const newStatus = user.status === "Active" ? "Disabled" : "Active";
    if (!UI.confirmAction(`${newStatus === "Disabled" ? "Disable" : "Enable"} access for ${user.fullName}?`)) return;
    DB.update("users", id, { status: newStatus });
    const me = Auth.currentUser();
    DB.logAudit({
      userId: me.id,
      username: me.username,
      action: newStatus === "Disabled" ? "Disable User" : "Enable User",
      details: `${newStatus === "Disabled" ? "Disabled" : "Enabled"} account "${user.username}"`,
    });
    UI.toast(`Account ${newStatus.toLowerCase()}.`, "info");
    renderTable();
  }

  function resetPassword(id) {
    const user = DB.getById("users", id);
    UI.openModal(`
      <h3>Reset Password</h3>
      <p class="small">Set a new temporary password for <b>${UI.escapeHtml(user.fullName)}</b>. Share it with them directly.</p>
      <form id="resetForm" style="margin-top:14px;">
        <label for="newPass">New Password</label>
        <input type="text" id="newPass" required minlength="6" />
        <div class="modal-close-row">
          <button type="button" class="btn btn-outline btn-sm" onclick="UI.closeModal()">Cancel</button>
          <button type="submit" class="btn btn-primary btn-sm">Set Password</button>
        </div>
      </form>
    `);
    document.getElementById("resetForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const pw = document.getElementById("newPass").value;
      if (pw.length < 6) {
        UI.toast("Password must be at least 6 characters.", "error");
        return;
      }
      const hash = await MJCrypto.hashPassword(pw);
      DB.update("users", id, { passwordHash: hash, mustChangePassword: true });
      const me = Auth.currentUser();
      DB.logAudit({ userId: me.id, username: me.username, action: "Reset Password", details: `Reset password for "${user.username}"` });
      UI.closeModal();
      UI.toast("Password reset.", "success");
    });
  }

  function remove(id) {
    const user = DB.getById("users", id);
    const me = Auth.currentUser();
    if (user.id === me.id) {
      UI.toast("You can't delete your own account while signed in.", "error");
      return;
    }
    const remainingAdmins = DB.all("users").filter((u) => u.role === "Administrator" && u.id !== id);
    if (user.role === "Administrator" && remainingAdmins.length === 0) {
      UI.toast("You can't delete the last remaining administrator.", "error");
      return;
    }
    if (!UI.confirmAction(`Permanently delete the account "${user.username}"? This cannot be undone — their name will still appear on records they've entered, but they will no longer be able to sign in.`)) return;

    DB.remove("users", id);
    DB.logAudit({ userId: me.id, username: me.username, action: "Delete User", details: `Permanently deleted account "${user.username}"` });
    UI.toast("User deleted.", "info");
    renderTable();
  }

  return { render, openForm, resetPassword, toggleStatus, exportExcel, remove };
})();
