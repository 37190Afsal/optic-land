/**
 * OPTICLAND Admin - Contact Messages Management
 * View customer inquiries, read details, mark read/unread, and delete messages.
 */
(function () {
  let messages = [];
  let client = null;

  function renderMessages() {
    const container = document.getElementById('messagesListContainer');
    const summaryEl = document.getElementById('messagesSummaryText');
    const filterEl = document.getElementById('msgFilterSelect');
    const { escapeHtml, formatTimeAgo } = window.OpticSupabase;

    const filter = filterEl ? filterEl.value : 'All';
    const filtered = messages.filter((m) => {
      if (filter === 'Unread') return !m.is_read;
      if (filter === 'Read') return m.is_read;
      return true;
    });

    const unreadCount = messages.filter((m) => !m.is_read).length;
    if (summaryEl) {
      summaryEl.textContent = `${messages.length} total message${messages.length === 1 ? '' : 's'} (${unreadCount} unread)`;
    }

    if (filtered.length === 0) {
      container.innerHTML = '<p style="padding:28px; text-align:center; color:var(--text-muted);">No contact messages in this view.</p>';
      return;
    }

    container.innerHTML = filtered
      .map(
        (m) => `
        <article class="message-row-card ${m.is_read ? '' : 'unread'}">
          <div style="flex:1; min-width:240px;">
            <div class="message-meta">
              <span class="message-sender">${escapeHtml(m.customer_name)}</span>
              <span class="cat-chip">${escapeHtml(m.phone)}</span>
              ${m.email ? `<span style="font-size:0.82rem; color:var(--text-muted);">${escapeHtml(m.email)}</span>` : ''}
              <span style="font-size:0.78rem; color:var(--text-muted);">&bull; ${escapeHtml(formatTimeAgo(m.created_at))}</span>
              ${!m.is_read ? '<span class="cat-chip" style="background:#0866B5; color:#FFFFFF;">New</span>' : ''}
            </div>
            <p class="message-body-preview">${escapeHtml(m.message)}</p>
          </div>
          <div style="display:flex; flex-wrap:wrap; gap:8px;">
            <button type="button" class="btn btn-outline btn-xs" data-view-msg="${escapeHtml(m.id)}">Read</button>
            <button type="button" class="btn btn-primary btn-xs" data-toggle-read="${escapeHtml(m.id)}">
              ${m.is_read ? 'Mark Unread' : 'Mark Read'}
            </button>
            <button type="button" class="btn btn-danger btn-xs" data-del-msg="${escapeHtml(m.id)}">Delete</button>
          </div>
        </article>`
      )
      .join('');

    container.querySelectorAll('[data-view-msg]').forEach((btn) => {
      btn.addEventListener('click', () => openMessageDetail(btn.getAttribute('data-view-msg')));
    });

    container.querySelectorAll('[data-toggle-read]').forEach((btn) => {
      btn.addEventListener('click', () => toggleReadState(btn.getAttribute('data-toggle-read')));
    });

    container.querySelectorAll('[data-del-msg]').forEach((btn) => {
      btn.addEventListener('click', () => deleteMessage(btn.getAttribute('data-del-msg')));
    });
  }

  async function toggleReadState(id, forceRead = null) {
    const target = messages.find((m) => m.id === id);
    if (!target) return;
    const nextRead = forceRead !== null ? forceRead : !target.is_read;

    const { error } = await client
      .from('contact_messages')
      .update({ is_read: nextRead })
      .eq('id', id);
    if (error) {
      window.OpticAdmin.showToast(error.message);
      return;
    }

    target.is_read = nextRead;
    renderMessages();
    window.OpticAdmin.refreshUnreadBadge();
  }

  async function deleteMessage(id) {
    const target = messages.find((m) => m.id === id);
    if (!target || !window.confirm(`Delete message from ${target.customer_name}?`)) return;

    const { error } = await client.from('contact_messages').delete().eq('id', id);
    if (error) {
      window.OpticAdmin.showToast(error.message);
      return;
    }
    messages = messages.filter((m) => m.id !== id);
    renderMessages();
    window.OpticAdmin.refreshUnreadBadge();
    window.OpticAdmin.showToast('Message deleted.');
  }

  async function openMessageDetail(id) {
    const target = messages.find((m) => m.id === id);
    if (!target) return;

    if (!target.is_read) {
      await toggleReadState(id, true);
    }

    const modal = document.getElementById('messageDetailModal');
    const body = document.getElementById('msgModalBody');
    const { escapeHtml } = window.OpticSupabase;

    const cleanPhone = (target.phone || '').replace(/\D/g, '');
    const waPhone = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;

    body.innerHTML = `
      <div><strong>Customer:</strong> ${escapeHtml(target.customer_name)}</div>
      <div><strong>Phone:</strong> <a href="tel:${escapeHtml(target.phone)}" style="color:var(--primary-blue); font-weight:700;">${escapeHtml(target.phone)}</a></div>
      <div><strong>Email:</strong> ${escapeHtml(target.email || 'Not provided')}</div>
      <div><strong>Received:</strong> ${escapeHtml(new Date(target.created_at).toLocaleString('en-IN'))}</div>
      <div style="background:var(--light-blue-soft); border:1px solid var(--border); border-radius:10px; padding:14px; white-space:pre-wrap; line-height:1.6;">${escapeHtml(target.message)}</div>
      <div style="display:flex; flex-wrap:wrap; gap:8px; margin-top:6px;">
        <a href="tel:${escapeHtml(target.phone)}" class="btn btn-primary btn-xs">Call Customer</a>
        <a href="https://wa.me/${escapeHtml(waPhone)}" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-xs">Reply on WhatsApp</a>
      </div>`;

    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
  }

  async function initMessagesPage() {
    const auth = await window.OpticAdmin.requireAdmin();
    if (!auth) return;
    client = auth.client;

    const modal = document.getElementById('messageDetailModal');
    document.getElementById('closeMsgModal').addEventListener('click', () => {
      modal.classList.remove('open');
      modal.setAttribute('aria-hidden', 'true');
    });
    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        modal.classList.remove('open');
        modal.setAttribute('aria-hidden', 'true');
      }
    });

    document.getElementById('msgFilterSelect').addEventListener('change', renderMessages);

    const { data, error } = await client
      .from('contact_messages')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      window.OpticAdmin.showToast(error.message);
      return;
    }

    messages = data || [];
    renderMessages();
  }

  document.addEventListener('DOMContentLoaded', initMessagesPage);
})();

