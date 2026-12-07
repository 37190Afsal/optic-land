/**
 * OPTICLAND Admin - Dashboard Overview
 * Dynamically loads real counts, Manage Frames preview, and Recent Activity from Supabase.
 */
(function () {
  const CATEGORY_FALLBACK = {
    Men: '../assets/frames/frame-men.jpg',
    Women: '../assets/frames/frame-women.jpg',
    Kids: '../assets/frames/frame-kids.jpg',
    Unisex: '../assets/frames/frame-unisex.svg'
  };

  let allFrames = [];
  let currentPage = 1;
  const perPage = 4;

  function renderFramesGrid(client) {
    const grid = document.getElementById('dashFramesGrid');
    const pag = document.getElementById('dashFramesPagination');
    const searchEl = document.getElementById('dashFramesSearch');
    const catEl = document.getElementById('dashFramesCategory');
    if (!grid) return;

    const { escapeHtml, formatPrice, resolveAssetUrl } = window.OpticSupabase;
    const q = (searchEl ? searchEl.value : '').toLowerCase().trim();
    const cat = catEl ? catEl.value : 'All';

    const filtered = allFrames.filter((f) => {
      const mCat = cat === 'All' || f.category === cat;
      const mQ = !q || (f.name || '').toLowerCase().includes(q) || (f.description || '').toLowerCase().includes(q);
      return mCat && mQ;
    });

    const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
    if (currentPage > totalPages) currentPage = totalPages;
    const slice = filtered.slice((currentPage - 1) * perPage, currentPage * perPage);

    if (slice.length === 0) {
      grid.innerHTML = '<p style="grid-column:1/-1; padding:24px; text-align:center; color:var(--text-muted);">No frames match your search.</p>';
      pag.innerHTML = '';
      return;
    }

    grid.innerHTML = slice
      .map((item) => {
        const fb = CATEGORY_FALLBACK[item.category] || CATEGORY_FALLBACK.Men;
        const imgSrc = resolveAssetUrl(item.image_url, fb);
        return `
          <article class="admin-product-card">
            <div class="admin-product-img">
              <img src="${escapeHtml(imgSrc)}" alt="${escapeHtml(item.name)}" />
              <span class="status-badge ${item.is_active ? 'active' : 'inactive'}">
                ${item.is_active ? 'Active' : 'Inactive'}
              </span>
            </div>
            <div class="admin-product-body">
              <h3 class="admin-product-title">${escapeHtml(item.name)}</h3>
              <div class="admin-product-meta">
                <span class="cat-chip">${escapeHtml(item.category)}</span>
                <span>&bull; ${escapeHtml(formatPrice(item.price))}</span>
              </div>
              <div class="admin-product-actions">
                <a href="frames.html?edit=${encodeURIComponent(item.id)}" class="btn btn-primary btn-xs">Edit</a>
                <button type="button" class="btn btn-danger btn-xs" data-dash-del="${escapeHtml(item.id)}">Delete</button>
              </div>
            </div>
          </article>`;
      })
      .join('');

    grid.querySelectorAll('[data-dash-del]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-dash-del');
        const target = allFrames.find((f) => f.id === id);
        if (!target || !window.confirm(`Delete "${target.name}"?`)) return;

        const { error } = await client.from('frames').delete().eq('id', id);
        if (error) {
          window.OpticAdmin.showToast(error.message);
          return;
        }
        if (target.image_url) {
          await window.OpticSupabase.deleteProductImageByUrl(target.image_url);
        }
        allFrames = allFrames.filter((f) => f.id !== id);
        document.getElementById('statFramesCount').textContent = String(allFrames.length);
        renderFramesGrid(client);
        window.OpticAdmin.showToast('Frame deleted.');
      });
    });

    window.OpticAdmin.renderPagination(pag, currentPage, totalPages, (next) => {
      currentPage = next;
      renderFramesGrid(client);
    });
  }

  function renderRecentActivity(frames, sunglasses, messages) {
    const container = document.getElementById('recentActivityList');
    if (!container) return;

    const { escapeHtml, formatTimeAgo } = window.OpticSupabase;
    const events = [];

    (frames || []).slice(0, 4).forEach((f) => {
      const updated = f.updated_at && f.updated_at !== f.created_at;
      events.push({
        type: updated ? 'edit' : 'add',
        symbol: updated ? '&#9998;' : '+',
        text: `${updated ? 'Frame updated' : 'Frame added'} &ndash; ${escapeHtml(f.name)}`,
        ts: updated ? f.updated_at : f.created_at
      });
    });

    (sunglasses || []).slice(0, 3).forEach((s) => {
      events.push({
        type: 'add',
        symbol: '+',
        text: `Sunglasses added &ndash; ${escapeHtml(s.name)}`,
        ts: s.created_at
      });
    });

    (messages || []).slice(0, 3).forEach((m) => {
      events.push({
        type: 'msg',
        symbol: '&#9993;',
        text: `Inquiry from ${escapeHtml(m.customer_name)}`,
        ts: m.created_at
      });
    });

    events.sort((a, b) => new Date(b.ts).getTime() - new Date(a.ts).getTime());
    const topEvents = events.slice(0, 5);

    if (topEvents.length === 0) {
      container.innerHTML = '<p style="color:var(--text-muted); font-size:0.88rem;">No recent store activity yet.</p>';
      return;
    }

    container.innerHTML = topEvents
      .map(
        (ev) => `
        <div class="activity-item">
          <div class="activity-left">
            <span class="activity-icon ${ev.type}">${ev.symbol}</span>
            <span class="activity-text">${ev.text}</span>
          </div>
          <span class="activity-time">${escapeHtml(formatTimeAgo(ev.ts))}</span>
        </div>`
      )
      .join('');
  }

  async function initDashboard() {
    const auth = await window.OpticAdmin.requireAdmin();
    if (!auth) return;

    const { client } = auth;

    const [framesRes, sunRes, srvRes, msgRes] = await Promise.all([
      client.from('frames').select('*').order('created_at', { ascending: false }),
      client.from('sunglasses').select('id, name, created_at').order('created_at', { ascending: false }),
      client.from('services').select('id', { count: 'exact', head: true }),
      client.from('contact_messages').select('id, customer_name, created_at').order('created_at', { ascending: false })
    ]);

    allFrames = framesRes.data || [];
    const sunglassesList = sunRes.data || [];
    const messagesList = msgRes.data || [];

    document.getElementById('statFramesCount').textContent = String(allFrames.length);
    document.getElementById('statSunglassesCount').textContent = String(sunglassesList.length);
    document.getElementById('statServicesCount').textContent = String(srvRes.count ?? 0);
    document.getElementById('statMessagesCount').textContent = String(messagesList.length);

    renderFramesGrid(client);
    renderRecentActivity(allFrames, sunglassesList, messagesList);

    const searchEl = document.getElementById('dashFramesSearch');
    const catEl = document.getElementById('dashFramesCategory');
    if (searchEl) {
      searchEl.addEventListener('input', () => {
        currentPage = 1;
        renderFramesGrid(client);
      });
    }
    if (catEl) {
      catEl.addEventListener('change', () => {
        currentPage = 1;
        renderFramesGrid(client);
      });
    }
  }

  document.addEventListener('DOMContentLoaded', initDashboard);
})();

