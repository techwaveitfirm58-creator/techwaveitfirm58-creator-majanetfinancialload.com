/* ============================================================
   profile.js — my account / change own password
   ============================================================ */

const Profile = (() => {
  function render() {
    const user = Auth.currentUser();
    const myLogins = DB.all("audit")
      .filter((a) => a.userId === user.id && a.action === "Login" && a.success)
      .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
      .slice(0, 5);

    const root = document.getElementById("viewRoot");
    root.innerHTML = `
      <div class="ledger-rule"></div>
      <div class="panel">
        <div class="panel-head">
          <div>
            <h2>My Profile</h2>
            <div class="desc">Account details and password.</div>
          </div>
        </div>
        <div class="logo-uploader">
          <div class="logo-preview" id="myPhotoPreview" style="border-radius:50%; width:88px; height:88px;">
            ${user.photo ? `<img src="${user.photo}" />` : UI.avatarHtml(user.fullName, null, 88)}
          </div>
          <div>
            <input type="file" id="myPhotoInput" accept="image/*" />
            <div class="field-hint" style="margin-top:6px;">Shown on your sidebar and in records you enter.</div>
          </div>
        </div>
        <div class="field-row">
          <div><label class="small">Full Name</label><p style="color:var(--color-ink)">${UI.escapeHtml(user.fullName)}</p></div>
          <div><label class="small">Username</label><p style="color:var(--color-ink)">${UI.escapeHtml(user.username)}</p></div>
        </div>
        <div class="field-row">
          <div><label class="small">Role</label><p style="color:var(--color-ink)">${UI.escapeHtml(user.role)}</p></div>
          <div><label class="small">Account Created</label><p style="color:var(--color-ink)">${UI.dateFmt(user.createdAt)}</p></div>
        </div>
      </div>

      <div class="panel">
        <div class="panel-head"><div><h2>Change Password</h2><div class="desc">${user.mustChangePassword ? "Please set your own password." : "Update your password whenever you like."}</div></div></div>
        <form id="pwForm">
          <label for="curPw">Current Password</label>
          <input type="password" id="curPw" required />
          <label for="newPw">New Password</label>
          <input type="password" id="newPw" required minlength="6" />
          <label for="confirmPw">Confirm New Password</label>
          <input type="password" id="confirmPw" required minlength="6" />
          <button type="submit" class="btn btn-primary">Update Password</button>
        </form>
      </div>

      <div class="panel">
        <div class="panel-head"><div><h2>Recent Sign-Ins</h2><div class="desc">Your last few successful logins.</div></div></div>
        ${myLogins.length ? `
          <div class="table-wrap">
            <table>
              <thead><tr><th>When</th></tr></thead>
              <tbody>${myLogins.map((l) => `<tr><td class="mono small">${UI.dateTimeFmt(l.timestamp)}</td></tr>`).join("")}</tbody>
            </table>
          </div>
        ` : `<p class="text-muted small">No prior sign-ins recorded.</p>`}
      </div>
    `;

    document.getElementById("myPhotoInput").addEventListener("change", async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      try {
        const dataUrl = await UI.fileToResizedDataUrl(file, 260, 0.75);
        DB.update("users", user.id, { photo: dataUrl });
        document.getElementById("myPhotoPreview").innerHTML = `<img src="${dataUrl}" />`;
        window.App?.refreshCurrentUser();
        UI.toast("Profile photo updated.", "success");
      } catch (err) {
        UI.toast(err.message, "error");
      }
    });

    document.getElementById("pwForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const cur = document.getElementById("curPw").value;
      const next = document.getElementById("newPw").value;
      const confirm = document.getElementById("confirmPw").value;
      if (next !== confirm) {
        UI.toast("New password and confirmation do not match.", "error");
        return;
      }
      const result = await Auth.changeOwnPassword(user.id, cur, next);
      if (result.ok) {
        UI.toast("Password updated.", "success");
        document.getElementById("pwForm").reset();
      } else {
        UI.toast(result.message, "error");
      }
    });
  }

  return { render };
})();
