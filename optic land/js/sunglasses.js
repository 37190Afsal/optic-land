/**
 * OPTICLAND - Public Sunglasses Page
 * Loads all active sunglasses from Supabase with style filtering & search.
 */
(function () {
  const STYLE_FALLBACK = {
    Aviator: 'assets/sunglasses/sun-aviator.jpg',
    Wayfarer: 'assets/sunglasses/sun-wayfarer.svg',
    Round: 'assets/sunglasses/sun-round.svg',
    Square: 'assets/sunglasses/sun-square.svg',
    'Cat-Eye': 'assets/sunglasses/sun-cateye.svg'
  };

  let allSunglasses = [];
  let activeCategory = 'All';
  let searchQuery = '';

  function renderSunglasses() {
    const grid = document.getElementById('sunglassesGrid');
    const countText = document.getElementById('sunglassesCountText');
    if (!grid) return;

    const { escapeHtml, formatPrice, resolveAssetUrl } = window.OpticSupabase;
    const q = searchQuery.toLowerCase().trim();

    const filtered = allSunglasses.filter((item) => {
      const catMatch = activeCategory === 'All' || item.category === activeCategory;
      const textMatch =
        !q ||
        (item.name || '').toLowerCase().includes(q) ||
        (item.category || '').toLowerCase().includes(q) ||
        (item.frame_type || '').toLowerCase().includes(q) ||
        (item.description || '').toLowerCase().includes(q);
      return catMatch && textMatch;
    });

    if (countText) {
      countText.textContent = `Showing ${filtered.length} sunglasses item${filtered.length === 1 ? '' : 's'}${activeCategory !== 'All' ? ' in ' + activeCategory : ''}`;
    }

    if (filtered.length === 0) {
      grid.innerHTML =
        '<div class="empty-state"><h3>No matching sunglasses found</h3><p>Try clearing your search or selecting another style.</p></div>';
      return;
    }

    grid.innerHTML = filtered
      .map((item) => {
        const fb = STYLE_FALLBACK[item.category] || STYLE_FALLBACK.Aviator;
        const imgSrc = resolveAssetUrl(item.image_url, fb);
        return `
          <article class="product-card">
            <div class="product-card-img">
              <img src="${escapeHtml(imgSrc)}" alt="${escapeHtml(item.name)}" loading="lazy" />
              <span class="product-badge">${escapeHtml(item.category)}</span>
            </div>
            <div class="product-card-body">
              <h2 class="product-card-title">${escapeHtml(item.name)}</h2>
              <div class="product-card-meta">
                <span class="product-type-tag">${escapeHtml(item.frame_type || 'UV400 Polarized')}</span>
                <span class="product-price">${escapeHtml(formatPrice(item.price))}</span>
              </div>
              <p class="product-desc">${escapeHtml(item.description || 'UV-protective sunglasses available at OpticLand.')}</p>
              <div class="product-card-footer">
                <button type="button" class="btn btn-primary btn-sm" data-view-id="${escapeHtml(item.id)}">View Details</button>
              </div>
            </div>
          </article>`;
      })
      .join('');

    grid.querySelectorAll('[data-view-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-view-id');
        const found = filtered.find((item) => item.id === id);
        if (found) {
          const fb = STYLE_FALLBACK[found.category] || STYLE_FALLBACK.Aviator;
          window.openProductModal(found, fb);
        }
      });
    });
  }

  async function initSunglassesPage() {
    const grid = document.getElementById('sunglassesGrid');
    if (!grid) return;

    const params = new URLSearchParams(window.location.search);
    const paramCat = params.get('category');
    const paramQ = params.get('q');

    if (paramCat && ['Aviator', 'Wayfarer', 'Round', 'Square', 'Cat-Eye'].includes(paramCat)) {
      activeCategory = paramCat;
    }
    if (paramQ) searchQuery = paramQ;

    const searchInput = document.getElementById('sunglassesSearchInput');
    if (searchInput) {
      searchInput.value = searchQuery;
      searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value;
        renderSunglasses();
      });
    }

    const filterBtns = document.querySelectorAll('#sunglassesCategoryFilters .filter-pill');
    filterBtns.forEach((btn) => {
      const cat = btn.getAttribute('data-category');
      btn.classList.toggle('active', cat === activeCategory);
      btn.addEventListener('click', () => {
        activeCategory = cat;
        filterBtns.forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        renderSunglasses();
      });
    });

    try {
      const { data, configured } = await window.OpticSupabase.fetchActiveSunglasses();
      if (!configured) {
        grid.innerHTML =
          '<div class="empty-state"><h3>Supabase Not Configured</h3><p>Add your Supabase URL and Anon Key in <code>js/config.js</code> to load active sunglasses.</p></div>';
        return;
      }
      allSunglasses = data;
      renderSunglasses();
    } catch (err) {
      grid.innerHTML =
        '<div class="empty-state"><h3>Failed to load sunglasses</h3><p>Please check your Supabase setup and try again.</p></div>';
    }
  }

  document.addEventListener('DOMContentLoaded', initSunglassesPage);
})();

