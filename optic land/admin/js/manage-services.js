/**
 * OPTICLAND Admin - Manage Services CRUD
 */
(function () {
  let services = [];
  let client = null;

  function initServicesAdmin() {
    const grid = document.getElementById('adminServicesGrid');
    const modal = document.getElementById('serviceModal');
    const modalTitle = document.getElementById('serviceModalTitle');
    const form = document.getElementById('serviceForm');
    const alertBox = document.getElementById('serviceFormAlert');
    const saveBtn = document.getElementById('saveServiceBtn');

    const idEl = document.getElementById('serviceId');
    const existingImgEl = document.getElementById('serviceExistingImageUrl');
    const nameEl = document.getElementById('serviceName');
    const activeEl = document.getElementById('serviceActive');
    const descEl = document.getElementById('serviceDescription');
    const fileEl = document.getElementById('serviceImageFile');
    const previewEl = document.getElementById('serviceImagePreview');

    function setAlert(msg) {
      if (!msg) {
        alertBox.className = 'alert-banner';
        alertBox.textContent = '';
      } else {
        alertBox.className = 'alert-banner error';
        alertBox.textContent = msg;
      }
    }

    function openModal(srv = null) {
      setAlert('');
      form.reset();
      if (srv) {
        modalTitle.textContent = 'Edit Service';
        idEl.value = srv.id;
        existingImgEl.value = srv.image_url || '';
        nameEl.value = srv.name || '';
        activeEl.value = srv.is_active ? 'true' : 'false';
        descEl.value = srv.description || '';
        previewEl.innerHTML = srv.image_url
          ? `<img src="${window.OpticSupabase.escapeHtml(window.OpticSupabase.resolveAssetUrl(srv.image_url, ''))}" alt="Service" />`
          : 'Default icon';
      } else {
        modalTitle.textContent = 'Add Service';
        idEl.value = '';
        existingImgEl.value = '';
        activeEl.value = 'true';
        previewEl.textContent = 'Default icon';
      }
      modal.classList.add('open');
      modal.setAttribute('aria-hidden', 'false');
    }

    function closeModal() {
      modal.classList.remove('open');
      modal.setAttribute('aria-hidden', 'true');
    }

    fileEl.addEventListener('change', () => {
      const file = fileEl.files && fileEl.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        previewEl.innerHTML = `<img src="${ev.target.result}" alt="Preview" />`;
      };
      reader.readAsDataURL(file);
    });

    function render() {
      const { escapeHtml, resolveAssetUrl, getServiceIconSvg } = window.OpticSupabase;
      if (services.length === 0) {
        grid.innerHTML = '<p style="grid-column:1/-1; padding:28px; text-align:center; color:var(--text-muted);">No services added yet.</p>';
        return;
      }

      grid.innerHTML = services
        .map((srv) => {
          const iconHtml = srv.image_url
            ? `<img src="${escapeHtml(resolveAssetUrl(srv.image_url, ''))}" alt="${escapeHtml(srv.name)}" style="width:100%; height:100%; object-fit:cover;" />`
            : `<div style="display:grid; place-items:center; width:100%; height:100%; color:var(--primary-blue);">${getServiceIconSvg(srv.name)}</div>`;

          return `
            <article class="admin-product-card">
              <div class="admin-product-img" style="display:grid; place-items:center;">
                ${iconHtml}
                <span class="status-badge ${srv.is_active ? 'active' : 'inactive'}">
                  ${srv.is_active ? 'Active' : 'Inactive'}
                </span>
              </div>
              <div class="admin-product-body">
                <h3 class="admin-product-title">${escapeHtml(srv.name)}</h3>
                <p style="font-size:0.83rem; color:var(--text-muted); line-height:1.45;">${escapeHtml(srv.description || '')}</p>
                <div class="admin-product-actions">
                  <button type="button" class="btn btn-primary btn-xs" data-edit-srv="${escapeHtml(srv.id)}">Edit</button>
                  <button type="button" class="btn btn-danger btn-xs" data-del-srv="${escapeHtml(srv.id)}">Delete</button>
                  <button type="button" class="btn btn-outline btn-xs admin-product-toggle" data-toggle-srv="${escapeHtml(srv.id)}">
                    ${srv.is_active ? 'Deactivate' : 'Activate'}
                  </button>
                </div>
              </div>
            </article>`;
        })
        .join('');

      grid.querySelectorAll('[data-edit-srv]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const found = services.find((s) => s.id === btn.getAttribute('data-edit-srv'));
          if (found) openModal(found);
        });
      });

      grid.querySelectorAll('[data-toggle-srv]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const id = btn.getAttribute('data-toggle-srv');
          const found = services.find((s) => s.id === id);
          if (!found) return;
          const next = !found.is_active;
          const { error } = await client.from('services').update({ is_active: next }).eq('id', id);
          if (error) {
            window.OpticAdmin.showToast(error.message);
            return;
          }
          found.is_active = next;
          render();
          window.OpticAdmin.showToast(`Service ${next ? 'activated' : 'deactivated'}.`);
        });
      });

      grid.querySelectorAll('[data-del-srv]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const id = btn.getAttribute('data-del-srv');
          const found = services.find((s) => s.id === id);
          if (!found || !window.confirm(`Delete service "${found.name}"?`)) return;
          const { error } = await client.from('services').delete().eq('id', id);
          if (error) {
            window.OpticAdmin.showToast(error.message);
            return;
          }
          if (found.image_url) {
            await window.OpticSupabase.deleteProductImageByUrl(found.image_url);
          }
          services = services.filter((s) => s.id !== id);
          render();
          window.OpticAdmin.showToast('Service deleted.');
        });
      });
    }

    async function loadServices() {
      const { data, error } = await client
        .from('services')
        .select('*')
        .order('created_at', { ascending: true });
      if (error) {
        window.OpticAdmin.showToast(error.message);
        return;
      }
      services = data || [];
      render();
    }

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      setAlert('');

      saveBtn.disabled = true;
      saveBtn.textContent = 'Saving...';

      try {
        let imageUrl = existingImgEl.value.trim();
        const file = fileEl.files && fileEl.files[0];
        if (file) {
          const uploadedUrl = await window.OpticSupabase.uploadProductImage(file, 'services');
          if (imageUrl && imageUrl !== uploadedUrl) {
            await window.OpticSupabase.deleteProductImageByUrl(imageUrl);
          }
          imageUrl = uploadedUrl;
        }

        const payload = {
          name: nameEl.value.trim(),
          description: descEl.value.trim(),
          is_active: activeEl.value === 'true',
          image_url: imageUrl
        };

        const editId = idEl.value.trim();
        if (editId) {
          const { error } = await client.from('services').update(payload).eq('id', editId);
          if (error) throw error;
          window.OpticAdmin.showToast('Service updated!');
        } else {
          const { error } = await client.from('services').insert([payload]);
          if (error) throw error;
          window.OpticAdmin.showToast('Service added!');
        }

        closeModal();
        await loadServices();
      } catch (err) {
        setAlert(err.message || 'Failed to save service.');
      } finally {
        saveBtn.disabled = false;
        saveBtn.textContent = 'Save Service';
      }
    });

    document.getElementById('openAddServiceBtn').addEventListener('click', () => openModal(null));
    document.getElementById('closeServiceModal').addEventListener('click', closeModal);
    document.getElementById('cancelServiceModal').addEventListener('click', closeModal);
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeModal();
    });

    (async () => {
      const auth = await window.OpticAdmin.requireAdmin();
      if (!auth) return;
      client = auth.client;
      await loadServices();
    })();
  }

  document.addEventListener('DOMContentLoaded', initServicesAdmin);
})();

