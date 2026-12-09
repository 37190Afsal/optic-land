/**
 * OPTICLAND - Public Services Page
 * Dynamically loads active services from Supabase.
 */
(function () {
  async function initServicesPage() {
    const grid = document.getElementById('servicesPageGrid');
    if (!grid) return;

    const { escapeHtml, resolveAssetUrl, getServiceIconSvg } = window.OpticSupabase;

    try {
      const { data, configured } = await window.OpticSupabase.fetchActiveServices();
      if (!configured) {
        grid.innerHTML =
          '<div class="empty-state"><h3>Supabase Not Configured</h3><p>Configure <code>js/config.js</code> to load services dynamically from your database.</p></div>';
        return;
      }
      if (data.length === 0) {
        grid.innerHTML =
          '<div class="empty-state"><h3>No Services Listed Yet</h3><p>Services added in the Admin Dashboard will appear here.</p></div>';
        return;
      }

      grid.innerHTML = data
        .map((srv) => {
          const iconHtml = srv.image_url
            ? `<img src="${escapeHtml(resolveAssetUrl(srv.image_url, ''))}" alt="${escapeHtml(srv.name)}" />`
            : getServiceIconSvg(srv.name);
          return `
            <article class="service-card">
              <div class="service-icon-clean">${iconHtml}</div>
              <h3>${escapeHtml(srv.name)}</h3>
              <p>${escapeHtml(srv.description || '')}</p>
            </article>`;
        })
        .join('');
    } catch (err) {
      grid.innerHTML =
        '<div class="empty-state"><h3>Unable to load services</h3><p>Please verify your Supabase connection.</p></div>';
    }
  }

  document.addEventListener('DOMContentLoaded', initServicesPage);
})();

