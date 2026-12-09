
/**
 * OPTICLAND Admin - Authentication Guard, Session Check & Shared Admin Utilities
 * Protects all /admin/* routes using Supabase Auth + public.admin_users role verification.
 */
(function () {
  function showToast(msg) {
    const toast = document.getElementById('adminToast');
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 3200);
  }

  function initSidebar() {
    const hamburger = document.getElementById('adminHamburger');
    const sidebar = document.getElementById('adminSidebar');
    const overlay = document.getElementById('sidebarOverlay');
    if (!hamburger || !sidebar || !overlay) return;

    const toggle = (force) => {
      const open = typeof force === 'boolean' ? force : !sidebar.classList.contains('open');
      sidebar.classList.toggle('open', open);
      overlay.classList.toggle('open', open);
    };

    hamburger.addEventListener('click', () => toggle());
    overlay.addEventListener('click', () => toggle(false));
  }

  async function refreshUnreadBadge() {
    const badge = document.getElementById('sidebarUnreadBadge');
    const client = window.OpticSupabase.getClient();
    if (!badge || !client) return;

    const { count, error } = await client
      .from('contact_messages')
      .select('id', { count: 'exact', head: true })
      .eq('is_read', false);

    if (!error && typeof count === 'number' && count > 0) {
      badge.textContent = String(count);
      badge.style.display = 'inline-block';
    } else {
      badge.style.display = 'none';
    }
  }

  // UPDATED: Admin verification with debugging
  async function verifyAdminUser(client, session) {
    if (!session || !session.user) {
      console.error('Admin verification failed: No authenticated session.');
      return false;
    }

    console.log('Checking admin user ID:', session.user.id);
    console.log('Checking admin email:', session.user.email);

    const { data, error } = await client
      .from('admin_users')
      .select('user_id, role')
      .eq('user_id', session.user.id)
      .eq('role', 'admin')
      .maybeSingle();

    if (error) {
      console.error('Admin verification database error:', error);
      return false;
    }

    console.log('Admin record returned by Supabase:', data);

    if (!data) {
      console.error('No matching admin record found.');
      return false;
    }

    console.log('Admin verification successful.');
    return true;
  }

  /**
   * Verifies active authenticated admin session.
   * Redirects to login.html if unauthorized.
   */
  async function requireAdmin() {
    const client = window.OpticSupabase.getClient();
    if (!client) {
      window.location.replace('login.html?error=unconfigured');
      return null;
    }

    const { data: { session }, error } = await client.auth.getSession();

    if (error || !session) {
      window.location.replace('login.html');
      return null;
    }

    const isAdmin = await verifyAdminUser(client, session);

    if (!isAdmin) {
      await client.auth.signOut();
      window.location.replace('login.html?error=unauthorized');
      return null;
    }

    const emailLabel = document.getElementById('adminEmailLabel');

    if (emailLabel && session.user.email) {
      emailLabel.textContent = session.user.email.split('@')[0];
    }

    const gate = document.getElementById('authGate');
    if (gate) gate.classList.add('hidden');

    initSidebar();
    refreshUnreadBadge();
    bindLogoutButtons(client);

    return { client, session };
  }

  function bindLogoutButtons(client) {
    document.querySelectorAll('[data-admin-logout]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        btn.disabled = true;
        await client.auth.signOut();
        window.location.replace('login.html');
      });
    });
  }

  /**
   * Renders pagination controls.
   */
  function renderPagination(containerEl, currentPage, totalPages, onPageChange) {
    if (!containerEl) return;

    if (totalPages <= 1) {
      containerEl.innerHTML = '';
      return;
    }

    let html = `<button type="button" class="page-btn" data-page="${currentPage - 1}" ${currentPage === 1 ? 'disabled' : ''}>&lsaquo;</button>`;

    for (let p = 1; p <= totalPages; p++) {
      html += `<button type="button" class="page-btn ${p === currentPage ? 'active' : ''}" data-page="${p}">${p}</button>`;
    }

    html += `<button type="button" class="page-btn" data-page="${currentPage + 1}" ${currentPage === totalPages ? 'disabled' : ''}>&rsaquo;</button>`;

    containerEl.innerHTML = html;

    containerEl.querySelectorAll('[data-page]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const next = Number(btn.getAttribute('data-page'));

        if (next >= 1 && next <= totalPages && next !== currentPage) {
          onPageChange(next);
        }
      });
    });
  }

  /**
   * Shared CRUD manager for Frames and Sunglasses admin pages.
   */
  function initProductCrudPage(cfg) {
    let items = [];
    let currentPage = 1;
    const perPage = 8;

    const gridEl = document.getElementById(cfg.gridId);
    const pagEl = document.getElementById(cfg.paginationId);
    const searchEl = document.getElementById(cfg.searchId);
    const catFilterEl = document.getElementById(cfg.catFilterId);
    const statusFilterEl = document.getElementById(cfg.statusFilterId);

    const modalEl = document.getElementById(cfg.modalId);
    const modalTitleEl = document.getElementById(cfg.modalTitleId);
    const formEl = document.getElementById(cfg.formId);
    const alertEl = document.getElementById(cfg.alertId);
    const saveBtn = document.getElementById(cfg.saveBtnId);

    const idEl = document.getElementById(cfg.idInputId);
    const existingImgEl = document.getElementById(cfg.existingImgInputId);
    const nameEl = document.getElementById(cfg.nameInputId);
    const catEl = document.getElementById(cfg.catInputId);
    const priceEl = document.getElementById(cfg.priceInputId);
    const typeEl = document.getElementById(cfg.typeInputId);
    const activeEl = document.getElementById(cfg.activeInputId);
    const descEl = document.getElementById(cfg.descInputId);
    const fileEl = document.getElementById(cfg.fileInputId);
    const previewEl = document.getElementById(cfg.previewId);

    let client = null;

    function setAlert(msg, type = 'error') {
      if (!alertEl) return;

      if (!msg) {
        alertEl.className = 'alert-banner';
        alertEl.textContent = '';
        return;
      }

      alertEl.className = `alert-banner ${type}`;
      alertEl.textContent = msg;
    }

    function openModal(item = null) {
      setAlert('');
      formEl.reset();

      if (item) {
        modalTitleEl.textContent = `Edit ${cfg.singular}`;
        idEl.value = item.id;
        existingImgEl.value = item.image_url || '';
        nameEl.value = item.name || '';
        catEl.value = item.category || cfg.defaultCategory;
        priceEl.value = item.price !== null && item.price !== undefined ? item.price : '';
        typeEl.value = item.frame_type || cfg.defaultType;
        activeEl.value = item.is_active ? 'true' : 'false';
        descEl.value = item.description || '';

        previewEl.innerHTML = item.image_url
          ? `<img src="${window.OpticSupabase.escapeHtml(window.OpticSupabase.resolveAssetUrl(item.image_url, cfg.fallbackImg))}" alt="Preview" />`
          : 'No image';
      } else {
        modalTitleEl.textContent = `Add New ${cfg.singular}`;
        idEl.value = '';
        existingImgEl.value = '';
        typeEl.value = cfg.defaultType;
        activeEl.value = 'true';
        previewEl.textContent = 'No image';
      }

      modalEl.classList.add('open');
      modalEl.setAttribute('aria-hidden', 'false');
    }

    function closeModal() {
      modalEl.classList.remove('open');
      modalEl.setAttribute('aria-hidden', 'true');
    }

    if (fileEl) {
      fileEl.addEventListener('change', () => {
        const file = fileEl.files && fileEl.files[0];
        if (!file) return;

        const reader = new FileReader();

        reader.onload = (ev) => {
          previewEl.innerHTML = `<img src="${ev.target.result}" alt="Selected preview" />`;
        };

        reader.readAsDataURL(file);
      });
    }

    function getFiltered() {
      const q = (searchEl ? searchEl.value : '').toLowerCase().trim();
      const cat = catFilterEl ? catFilterEl.value : 'All';
      const st = statusFilterEl ? statusFilterEl.value : 'All';

      return items.filter((item) => {
        const matchQ =
          !q ||
          (item.name || '').toLowerCase().includes(q) ||
          (item.description || '').toLowerCase().includes(q) ||
          (item.frame_type || '').toLowerCase().includes(q);

        const matchCat = cat === 'All' || item.category === cat;

        const matchSt =
          st === 'All' ||
          (st === 'Active' && item.is_active) ||
          (st === 'Inactive' && !item.is_active);

        return matchQ && matchCat && matchSt;
      });
    }

    function render() {
      const { escapeHtml, formatPrice, resolveAssetUrl } = window.OpticSupabase;

      const filtered = getFiltered();
      const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));

      if (currentPage > totalPages) currentPage = totalPages;

      const slice = filtered.slice(
        (currentPage - 1) * perPage,
        currentPage * perPage
      );

      if (slice.length === 0) {
        gridEl.innerHTML = `<p style="grid-column:1/-1; padding:28px; text-align:center; color:var(--text-muted);">No ${cfg.plural.toLowerCase()} found. Click "+ Add ${cfg.singular}" to create one.</p>`;
        pagEl.innerHTML = '';
        return;
      }

      gridEl.innerHTML = slice
        .map((item) => {
          const fallback =
            (cfg.categoryFallbacks && cfg.categoryFallbacks[item.category]) ||
            cfg.fallbackImg;

          const imgSrc = resolveAssetUrl(item.image_url, fallback);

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
                  <button type="button" class="btn btn-primary btn-xs" data-edit="${escapeHtml(item.id)}">Edit</button>
                  <button type="button" class="btn btn-danger btn-xs" data-delete="${escapeHtml(item.id)}">Delete</button>
                  <button type="button" class="btn btn-outline btn-xs admin-product-toggle" data-toggle="${escapeHtml(item.id)}">
                    ${item.is_active ? 'Deactivate' : 'Activate'}
                  </button>
                </div>
              </div>
            </article>`;
        })
        .join('');

      gridEl.querySelectorAll('[data-edit]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const found = items.find(
            (i) => i.id === btn.getAttribute('data-edit')
          );

          if (found) openModal(found);
        });
      });

      gridEl.querySelectorAll('[data-toggle]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const id = btn.getAttribute('data-toggle');
          const found = items.find((i) => i.id === id);

          if (!found) return;

          const nextState = !found.is_active;

          const { error } = await client
            .from(cfg.table)
            .update({ is_active: nextState })
            .eq('id', id);

          if (error) {
            showToast(error.message);
            return;
          }

          found.is_active = nextState;
          render();

          showToast(`${cfg.singular} marked ${nextState ? 'active' : 'inactive'}.`);
        });
      });

      gridEl.querySelectorAll('[data-delete]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const id = btn.getAttribute('data-delete');
          const found = items.find((i) => i.id === id);

          if (!found) return;

          if (!window.confirm(`Delete "${found.name}" permanently?`)) return;

          const { error } = await client
            .from(cfg.table)
            .delete()
            .eq('id', id);

          if (error) {
            showToast(error.message);
            return;
          }

          if (found.image_url) {
            await window.OpticSupabase.deleteProductImageByUrl(found.image_url);
          }

          items = items.filter((i) => i.id !== id);
          render();

          showToast(`${cfg.singular} deleted.`);
        });
      });

      renderPagination(pagEl, currentPage, totalPages, (nextPage) => {
        currentPage = nextPage;
        render();
      });
    }

    async function loadData() {
      const { data, error } = await client
        .from(cfg.table)
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        showToast(error.message);
        return;
      }

      items = data || [];
      render();

      const params = new URLSearchParams(window.location.search);

      if (params.get('action') === 'add') {
        openModal(null);
      } else if (params.get('edit')) {
        const target = items.find((i) => i.id === params.get('edit'));
        if (target) openModal(target);
      }
    }

    formEl.addEventListener('submit', async (e) => {
      e.preventDefault();
      setAlert('');

      const name = nameEl.value.trim();

      if (!name) {
        setAlert('Product name is required.');
        return;
      }

      saveBtn.disabled = true;
      saveBtn.textContent = 'Saving...';

      try {
        let imageUrl = existingImgEl.value.trim();
        const file = fileEl.files && fileEl.files[0];

        if (file) {
          const uploadedUrl = await window.OpticSupabase.uploadProductImage(
            file,
            cfg.storageFolder
          );

          if (imageUrl && imageUrl !== uploadedUrl) {
            await window.OpticSupabase.deleteProductImageByUrl(imageUrl);
          }

          imageUrl = uploadedUrl;
        }

        const parsedPrice = priceEl.value !== '' ? Number(priceEl.value) : null;

        const payload = {
          name,
          category: catEl.value,
          price: parsedPrice,
          frame_type: typeEl.value.trim() || cfg.defaultType,
          is_active: activeEl.value === 'true',
          description: descEl.value.trim(),
          image_url: imageUrl
        };

        const editId = idEl.value.trim();

        if (editId) {
          const { error } = await client
            .from(cfg.table)
            .update(payload)
            .eq('id', editId);

          if (error) throw error;

          showToast(`${cfg.singular} updated successfully!`);
        } else {
          const { error } = await client
            .from(cfg.table)
            .insert([payload]);

          if (error) throw error;

          showToast(`${cfg.singular} added successfully!`);
        }

        closeModal();
        await loadData();

      } catch (err) {
        setAlert(err.message || 'Failed to save record.');
      } finally {
        saveBtn.disabled = false;
        saveBtn.textContent = `Save ${cfg.singular}`;
      }
    });

    document.getElementById(cfg.addBtnId).addEventListener(
      'click',
      () => openModal(null)
    );

    document.getElementById(cfg.closeModalBtnId).addEventListener(
      'click',
      closeModal
    );

    document.getElementById(cfg.cancelModalBtnId).addEventListener(
      'click',
      closeModal
    );

    modalEl.addEventListener('click', (e) => {
      if (e.target === modalEl) closeModal();
    });

    [searchEl, catFilterEl, statusFilterEl].forEach((el) => {
      if (el) {
        el.addEventListener(
          el.tagName === 'INPUT' ? 'input' : 'change',
          () => {
            currentPage = 1;
            render();
          }
        );
      }
    });

    (async function start() {
      const auth = await requireAdmin();

      if (!auth) return;

      client = auth.client;
      await loadData();
    })();
  }

  // Handle Login Page Form
  function initLoginPage() {
    const form = document.getElementById('adminLoginForm');
    if (!form) return;

    const alertBox = document.getElementById('loginAlert');
    const emailInput = document.getElementById('adminEmail');
    const passInput = document.getElementById('adminPassword');
    const toggleBtn = document.getElementById('togglePasswordBtn');
    const submitBtn = document.getElementById('loginSubmitBtn');

    function showLoginError(msg) {
      if (!alertBox) return;

      alertBox.className = 'alert-banner error';
      alertBox.textContent = msg;
    }

    const params = new URLSearchParams(window.location.search);

    if (params.get('error') === 'unauthorized') {
      showLoginError('Access denied: this account does not have admin privileges.');
    } else if (params.get('error') === 'unconfigured') {
      showLoginError('Supabase is not configured yet. Please update js/config.js with your Supabase URL and Anon Key.');
    }

    if (toggleBtn && passInput) {
      const eyeShow = document.getElementById('eyeIconShow');
      const eyeHide = document.getElementById('eyeIconHide');

      toggleBtn.addEventListener('click', () => {
        const isPass = passInput.type === 'password';
        passInput.type = isPass ? 'text' : 'password';

        if (eyeShow && eyeHide) {
          eyeShow.style.display = isPass ? 'none' : 'block';
          eyeHide.style.display = isPass ? 'block' : 'none';
        }
      });
    }

    // Redirect immediately if already logged in as admin
    (async () => {
      const client = window.OpticSupabase.getClient();

      if (!client) return;

      const { data: { session } } = await client.auth.getSession();

      if (session && (await verifyAdminUser(client, session))) {
        window.location.replace('dashboard.html');
      }
    })();

    form.addEventListener('submit', async (e) => {
      e.preventDefault();

      if (alertBox) {
        alertBox.className = 'alert-banner';
        alertBox.textContent = '';
      }

      const client = window.OpticSupabase.getClient();

      if (!client) {
        showLoginError('Supabase credentials are not configured in js/config.js.');
        return;
      }

      submitBtn.disabled = true;
      submitBtn.textContent = 'Signing in...';

      try {
        const { data, error } = await client.auth.signInWithPassword({
          email: emailInput.value.trim(),
          password: passInput.value
        });

        if (error) throw error;

        const isAdmin = await verifyAdminUser(client, data.session);

        if (!isAdmin) {
          await client.auth.signOut();
          throw new Error('Access denied: this user is not listed in public.admin_users.');
        }

        window.location.replace('dashboard.html');

      } catch (err) {
        console.error('Admin login error:', err);

        showLoginError(err.message || 'Invalid email or password.');

        submitBtn.disabled = false;
        submitBtn.textContent = 'Login';
      }
    });
  }

  document.addEventListener('DOMContentLoaded', initLoginPage);

  window.OpticAdmin = {
    requireAdmin,
    showToast,
    refreshUnreadBadge,
    renderPagination,
    initProductCrudPage
  };
})();
