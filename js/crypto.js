/* ============================================================
   crypto.js — lightweight password hashing helper
   Uses the browser's built-in SubtleCrypto (SHA-256).
   NOTE: This is client-side hashing suitable for an offline /
   internal-use static app. It is NOT a substitute for a real
   server-side authentication system. See README.md.
   ============================================================ */

const MJCrypto = (() => {
  async function sha256Hex(text) {
    const enc = new TextEncoder().encode(text);
    const buf = await crypto.subtle.digest("SHA-256", enc);
    return Array.from(new Uint8Array(buf))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }

  // Simple per-install salt stored in localStorage so identical
  // passwords on different installs don't hash identically.
  function getSalt() {
    let salt = localStorage.getItem("mjflbc_salt");
    if (!salt) {
      salt = Array.from(crypto.getRandomValues(new Uint8Array(16)))
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");
      localStorage.setItem("mjflbc_salt", salt);
    }
    return salt;
  }

  async function hashPassword(password) {
    const salt = getSalt();
    return sha256Hex(salt + ":" + password);
  }

  async function verifyPassword(password, hash) {
    const computed = await hashPassword(password);
    return computed === hash;
  }

  return { hashPassword, verifyPassword };
})();
