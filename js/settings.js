/* ============================================================
   settings.js — branding, theme, and loan defaults
   (Administrator only)
   ============================================================ */

const Settings = (() => {
  const PRESET_PAIRS = [
    { primary: "#10453B", accent: "#C89B3C", name: "Forest & Gold (default)" },
    { primary: "#0B3D91", accent: "#E3B23C", name: "Navy & Gold" },
    { primary: "#7A1F2B", accent: "#D8A24A", name: "Maroon & Brass" },
    { primary: "#1B3B5F", accent: "#4FA3A0", name: "Slate & Teal" },
    { primary: "#2C2C2C", accent: "#C89B3C", name: "Charcoal & Gold" },
  ];

  function render() {
    const s = DB.getSettings();
    const root = document.getElementById("viewRoot");
    root.innerHTML = `
      <div class="ledger-rule"></div>
      <div class="panel">
        <div class="panel-head">
          <div>
            <h2>Branding &amp; Theme</h2>
            <div class="desc">Customize how the system looks — logo, colors, and company details.</div>
          </div>
        </div>

        <form id="settingsForm">
          <fieldset>
            <legend>Company Details</legend>
            <div class="field-row">
              <div>
                <label for="sCompanyName">Full Company Name</label>
                <input type="text" id="sCompanyName" value="${UI.escapeHtml(s.companyName)}" />
              </div>
              <div>
                <label for="sShortName">Short Name / Initials</label>
                <input type="text" id="sShortName" value="${UI.escapeHtml(s.shortName)}" />
              </div>
            </div>
            <label for="sTagline">Tagline</label>
            <input type="text" id="sTagline" value="${UI.escapeHtml(s.tagline)}" />
            <label for="sAddress">Address</label>
            <input type="text" id="sAddress" value="${UI.escapeHtml(s.address)}" />
            <div class="field-row">
              <div>
                <label for="sPhones">Contact Phone(s)</label>
                <input type="text" id="sPhones" value="${UI.escapeHtml(s.phones)}" />
              </div>
              <div>
                <label for="sEmail">Email</label>
                <input type="email" id="sEmail" value="${UI.escapeHtml(s.email)}" />
              </div>
            </div>
          </fieldset>

          <fieldset>
            <legend>Logo</legend>
            <div class="logo-uploader">
              <div class="logo-preview" id="logoPreview">
                ${s.logo ? `<img src="${s.logo}" />` : `<span class="logo-fallback">${(s.shortName || "MJ").slice(0, 2).toUpperCase()}</span>`}
              </div>
              <div>
                <input type="file" id="logoInput" accept="image/*" />
                <div class="field-hint" style="margin-top:6px;">PNG or JPG, square logos look best. Stored locally in this browser.</div>
                ${s.logo ? `<button type="button" class="btn btn-outline btn-sm" id="removeLogoBtn">Remove Logo</button>` : ""}
              </div>
            </div>
          </fieldset>

          <fieldset>
            <legend>Color Theme</legend>
            <label>Presets</label>
            <div class="swatch-row" id="presetRow">
              ${PRESET_PAIRS.map((p) => `
                <div class="swatch ${s.primaryColor === p.primary ? "selected" : ""}"
                     style="background:linear-gradient(135deg, ${p.primary} 50%, ${p.accent} 50%)"
                     title="${p.name}"
                     data-primary="${p.primary}" data-accent="${p.accent}"></div>
              `).join("")}
            </div>
            <div class="field-row">
              <div>
                <label for="sPrimary">Primary Color</label>
                <input type="color" id="sPrimary" value="${s.primaryColor}" style="height:44px; padding:4px;" />
              </div>
              <div>
                <label for="sAccent">Accent Color</label>
                <input type="color" id="sAccent" value="${s.accentColor}" style="height:44px; padding:4px;" />
              </div>
            </div>
            <label for="sMode">Appearance</label>
            <select id="sMode">
              <option value="light" ${s.mode === "light" ? "selected" : ""}>Light</option>
              <option value="dark" ${s.mode === "dark" ? "selected" : ""}>Dark</option>
            </select>
          </fieldset>

          <fieldset>
            <legend>Loan Defaults</legend>
            <div class="field-row">
              <div>
                <label for="sInterest">Default Loan Interest (%)</label>
                <input type="number" step="0.01" id="sInterest" value="${s.defaultInterestPercent}" />
              </div>
              <div>
                <label for="sFee">Default Processing Fee (USD)</label>
                <input type="number" step="0.01" id="sFee" value="${s.defaultProcessingFee}" />
              </div>
            </div>
          </fieldset>

          <button type="submit" class="btn btn-primary">Save Settings</button>
        </form>
      </div>
    `;

    document.getElementById("presetRow").querySelectorAll(".swatch").forEach((sw) => {
      sw.addEventListener("click", () => {
        document.getElementById("sPrimary").value = sw.dataset.primary;
        document.getElementById("sAccent").value = sw.dataset.accent;
        document.querySelectorAll("#presetRow .swatch").forEach((x) => x.classList.remove("selected"));
        sw.classList.add("selected");
      });
    });

    document.getElementById("logoInput").addEventListener("change", handleLogoUpload);
    const removeBtn = document.getElementById("removeLogoBtn");
    if (removeBtn) removeBtn.addEventListener("click", () => {
      document.getElementById("logoPreview").innerHTML = `<span class="logo-fallback">${(s.shortName || "MJ").slice(0, 2).toUpperCase()}</span>`;
      pendingLogo = "__remove__";
    });

    document.getElementById("settingsForm").addEventListener("submit", save);
  }

  let pendingLogo = undefined;

  function handleLogoUpload(e) {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 800 * 1024) {
      UI.toast("Please choose an image under 800KB.", "error");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      pendingLogo = reader.result;
      document.getElementById("logoPreview").innerHTML = `<img src="${reader.result}" />`;
    };
    reader.readAsDataURL(file);
  }

  function save(e) {
    e.preventDefault();
    const patch = {
      companyName: document.getElementById("sCompanyName").value.trim(),
      shortName: document.getElementById("sShortName").value.trim(),
      tagline: document.getElementById("sTagline").value.trim(),
      address: document.getElementById("sAddress").value.trim(),
      phones: document.getElementById("sPhones").value.trim(),
      email: document.getElementById("sEmail").value.trim(),
      primaryColor: document.getElementById("sPrimary").value,
      accentColor: document.getElementById("sAccent").value,
      mode: document.getElementById("sMode").value,
      defaultInterestPercent: parseFloat(document.getElementById("sInterest").value) || 0,
      defaultProcessingFee: parseFloat(document.getElementById("sFee").value) || 0,
    };
    if (pendingLogo === "__remove__") patch.logo = null;
    else if (pendingLogo) patch.logo = pendingLogo;

    DB.saveSettings(patch);
    pendingLogo = undefined;

    const user = Auth.currentUser();
    DB.logAudit({ userId: user.id, username: user.username, action: "Update Settings", details: "Branding/theme settings changed" });

    UI.applyTheme();
    UI.toast("Settings saved.", "success");
  }

  return { render };
})();
