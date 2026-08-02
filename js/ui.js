/* ============================================================
   ui.js — shared UI helpers used across dashboard modules
   ============================================================ */

const UI = (() => {
  function toast(message, type = "info") {
    let holder = document.getElementById("toastHolder");
    if (!holder) {
      holder = document.createElement("div");
      holder.id = "toastHolder";
      holder.className = "toast-holder";
      document.body.appendChild(holder);
    }
    const el = document.createElement("div");
    el.className = `toast toast-${type}`;
    el.textContent = message;
    holder.appendChild(el);
    requestAnimationFrame(() => el.classList.add("show"));
    setTimeout(() => {
      el.classList.remove("show");
      setTimeout(() => el.remove(), 300);
    }, 3200);
  }

  function money(amount) {
    const n = Number(amount || 0);
    return "$" + n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function dateFmt(iso) {
    if (!iso) return "—";
    const d = new Date(iso);
    if (isNaN(d)) return iso;
    return d.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
  }

  function dateTimeFmt(iso) {
    if (!iso) return "—";
    const d = new Date(iso);
    if (isNaN(d)) return iso;
    return d.toLocaleString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  function escapeHtml(str) {
    if (str === null || str === undefined) return "";
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  function openModal(html) {
    let overlay = document.getElementById("modalOverlay");
    if (!overlay) {
      overlay = document.createElement("div");
      overlay.id = "modalOverlay";
      overlay.className = "modal-overlay";
      document.body.appendChild(overlay);
    }
    overlay.innerHTML = `<div class="modal-box">${html}</div>`;
    overlay.classList.add("show");
    overlay.onclick = (e) => {
      if (e.target === overlay) closeModal();
    };
  }

  function closeModal() {
    const overlay = document.getElementById("modalOverlay");
    if (overlay) overlay.classList.remove("show");
  }

  function confirmAction(message) {
    return window.confirm(message);
  }

  // Export an array of plain objects to an .xlsx file (uses the SheetJS
  // library loaded via CDN in dashboard.html / print-list.html).
  function exportExcel(filename, sheetName, rows) {
    if (typeof XLSX === "undefined") {
      toast("Excel export isn't available offline (needs the SheetJS library).", "error");
      return;
    }
    if (!rows || !rows.length) {
      toast("Nothing to export yet.", "info");
      return;
    }
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, (sheetName || "Sheet1").slice(0, 31));
    XLSX.writeFile(wb, filename);
  }

  // Reads an image file, downsizes it, and returns a compressed JPEG
  // data URL — keeps photos small so localStorage doesn't fill up fast.
  function fileToResizedDataUrl(file, maxDim = 260, quality = 0.72) {
    return new Promise((resolve, reject) => {
      if (!file || !file.type || !file.type.startsWith("image/")) {
        reject(new Error("Please choose an image file."));
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          let { width, height } = img;
          if (width > height && width > maxDim) {
            height = Math.round(height * (maxDim / width));
            width = maxDim;
          } else if (height > maxDim) {
            width = Math.round(width * (maxDim / height));
            height = maxDim;
          }
          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, width, height);
          ctx.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL("image/jpeg", quality));
        };
        img.onerror = () => reject(new Error("That file couldn't be read as an image."));
        img.src = reader.result;
      };
      reader.onerror = () => reject(new Error("Could not read the file."));
      reader.readAsDataURL(file);
    });
  }

  function addMonths(dateStr, months) {
    if (!dateStr) return null;
    const d = new Date(dateStr);
    if (isNaN(d)) return null;
    d.setMonth(d.getMonth() + months);
    return d;
  }

  function daysBetween(a, b) {
    const MS = 24 * 60 * 60 * 1000;
    return Math.round((b - a) / MS);
  }

  // Renders a small circular avatar: photo if present, otherwise initials.
  function avatarHtml(name, photo, size = 32) {
    const initials = (name || "?").split(" ").filter(Boolean).map((p) => p[0]).slice(0, 2).join("").toUpperCase();
    const style = `width:${size}px;height:${size}px;border-radius:50%;object-fit:cover;flex-shrink:0;`;
    if (photo) {
      return `<img src="${photo}" style="${style}" alt="${escapeHtml(name)}" />`;
    }
    return `<span style="${style}display:inline-flex;align-items:center;justify-content:center;background:var(--color-accent-soft);color:var(--color-primary-dark);font-weight:700;font-size:${Math.round(size * 0.38)}px;font-family:var(--font-display);">${initials}</span>`;
  }

  // Applies saved theme (colors + logo + light/dark) to the current page.
  function applyTheme() {
    const settings = DB.getSettings();
    const root = document.documentElement;
    root.style.setProperty("--color-primary", settings.primaryColor);
    root.style.setProperty("--color-accent", settings.accentColor);
    document.body.setAttribute("data-mode", settings.mode || "light");

    document.querySelectorAll("[data-company-name]").forEach((el) => {
      el.textContent = settings.companyName;
    });
    document.querySelectorAll("[data-company-short]").forEach((el) => {
      el.textContent = settings.shortName;
    });
    document.querySelectorAll("[data-company-tagline]").forEach((el) => {
      el.textContent = settings.tagline;
    });
    document.querySelectorAll("[data-company-address]").forEach((el) => {
      el.textContent = settings.address;
    });
    document.querySelectorAll("[data-company-contact]").forEach((el) => {
      el.textContent = `${settings.phones} · ${settings.email}`;
    });
    document.querySelectorAll("[data-company-logo]").forEach((el) => {
      if (settings.logo) {
        el.innerHTML = `<img src="${settings.logo}" alt="Logo" />`;
      } else {
        const initials = (settings.shortName || "MJ").slice(0, 2).toUpperCase();
        el.innerHTML = `<span class="logo-fallback">${initials}</span>`;
      }
    });
    document.title = settings.shortName ? `${settings.shortName} · Records System` : "Loan Records System";
  }

  return {
    toast,
    money,
    dateFmt,
    dateTimeFmt,
    escapeHtml,
    openModal,
    closeModal,
    confirmAction,
    applyTheme,
    exportExcel,
    fileToResizedDataUrl,
    avatarHtml,
    addMonths,
    daysBetween,
  };
})();
