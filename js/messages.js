/* ============================================================
   messages.js — broadcast messages to all users
   ============================================================ */

const Messages = (() => {
  function markRead(id) {
    const user = Auth.currentUser();
    const msg = DB.getById("messages", id);
    if (!msg || !user) return;
    const readBy = msg.readBy || [];
    if (!readBy.includes(user.id)) {
      readBy.push(user.id);
      DB.update("messages", id, { readBy });
    }
    Notify.renderBell();
  }

  function render() {
    const user = Auth.currentUser();
    const isAdmin = user.role === "Administrator";
    const messages = [...DB.all("messages")].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    const root = document.getElementById("viewRoot");
    root.innerHTML = `
      <div class="ledger-rule"></div>
      <div class="panel">
        <div class="panel-head">
          <div>
            <h2>Messages</h2>
            <div class="desc">Announcements sent to everyone who uses this system.</div>
          </div>
          ${isAdmin ? `<button class="btn btn-accent btn-sm" onclick="Messages.openCompose()">＋ New Message</button>` : ""}
        </div>

        ${messages.length ? `
          <div id="messageList"></div>
        ` : `<div class="empty-state"><div class="ic">✉</div><p>No messages yet.</p></div>`}
      </div>
    `;

    if (messages.length) renderList(messages);
  }

  function renderList(messages) {
    const user = Auth.currentUser();
    const holder = document.getElementById("messageList");
    holder.innerHTML = messages.map((m) => {
      const isUnread = !(m.readBy || []).includes(user.id);
      return `
        <div class="panel" style="margin-bottom:12px; ${isUnread ? "border-left:3px solid var(--color-accent);" : ""}" onclick="Messages.markRead(${m.id})">
          <div class="flex-between">
            <h3 style="margin-bottom:2px;">${isUnread ? "● " : ""}${UI.escapeHtml(m.subject)}</h3>
            <span class="small text-muted">${UI.dateTimeFmt(m.createdAt)}</span>
          </div>
          <p class="small" style="margin-bottom:8px;">From ${UI.escapeHtml(m.sentByName)} · sent to all users</p>
          <p style="color:var(--color-ink); white-space:pre-wrap;">${UI.escapeHtml(m.body)}</p>
        </div>
      `;
    }).join("");
  }

  function openCompose() {
    UI.openModal(`
      <h3>New Message to All Users</h3>
      <p class="small">This will appear in every staff member's notification bell and Messages page.</p>
      <form id="msgForm" style="margin-top:14px;">
        <label for="mSubject">Subject</label>
        <input type="text" id="mSubject" required maxlength="120" />
        <label for="mBody">Message</label>
        <textarea id="mBody" required rows="5"></textarea>
        <div class="modal-close-row">
          <button type="button" class="btn btn-outline btn-sm" onclick="UI.closeModal()">Cancel</button>
          <button type="submit" class="btn btn-primary btn-sm">Send to All Users</button>
        </div>
      </form>
    `);
    document.getElementById("msgForm").addEventListener("submit", (e) => {
      e.preventDefault();
      send();
    });
  }

  function send() {
    const subject = document.getElementById("mSubject").value.trim();
    const body = document.getElementById("mBody").value.trim();
    if (!subject || !body) return;
    const user = Auth.currentUser();
    const id = DB.nextId("messages");
    DB.insert("messages", {
      id,
      subject,
      body,
      sentBy: user.id,
      sentByName: user.fullName,
      readBy: [user.id],
      createdAt: new Date().toISOString(),
    });
    DB.logAudit({ userId: user.id, username: user.username, action: "Send Message", details: `Broadcast: "${subject}"` });
    UI.closeModal();
    UI.toast("Message sent to all users.", "success");
    Notify.renderBell();
    render();
  }

  return { render, openCompose, send, markRead };
})();
