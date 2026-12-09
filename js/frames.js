/**
 * OPTICLAND - Public Frames Page
 * Loads all active frames from Supabase and enables live category filtering & search.
 */
(function () {
  const CATEGORY_FALLBACK = {
    Men: 'assets/frames/frame-men.jpg',
    Women: 'assets/frames/frame-women.jpg',
    Kids: 'assets/frames/frame-kids.jpg',
    Unisex: 'assets/frames/frame-unisex.svg'
  };

  let allFrames = [];
  let activeCategory = 'All';
  let searchQuery = '';

  function renderFrames() {
    const grid = document.getElementById('framesGrid');
    const countText = document.getElementById('framesCountText');
    if (!grid) return;

    const { escapeHtml, formatPrice, resolveAssetUrl } = window.OpticSupabase;
    const q = searchQuery.toLowerCase().trim();

    const filtered = allFrames.filter((frame) => {
      const catMatch = activeCategory === 'All' || frame.category === activeCategory;
      const textMatch =
        !q ||
        (frame.name || '').toLowerCase().includes(q) ||
        (frame.category || '').toLowerCase().includes(q) ||
        (frame.frame_type || '').toLowerCase().includes(q) ||
        (frame.description || '').toLowerCase().includes(q);
      return catMatch && textMatch;
    });

    if (countText) {
      countText.textContent = `Showing ${filtered.length} frame${filtered.length === 1 ? '' : 's'}${activeCategory !== 'All' ? ' in ' + activeCategory : ''}`;
    }

    if (filtered.length === 0) {
      grid.innerHTML =
        '<div class="empty-state"><h3>No matching frames found</h3><p>Try clearing your search or selecting a different category.</p></div>';
      return;
    }

    grid.innerHTML = filtered
      .map((frame) => {
        const fb = CATEGORY_FALLBACK[frame.category] || CATEGORY_FALLBACK.Men;
        const imgSrc = resolveAssetUrl(frame.image_url, fb);
        return `
          <article class="product-card">
            <div class="product-card-img">
              <img src="${escapeHtml(imgSrc)}" alt="${escapeHtml(frame.name)}" loading="lazy" />
              <span class="product-badge">${escapeHtml(frame.category)}</span>
            </div>
            <div class="product-card-body">
              <h2 class="product-card-title">${escapeHtml(frame.name)}</h2>
              <div class="product-card-meta">
                <span class="product-type-tag">${escapeHtml(frame.frame_type || 'Optical Frame')}</span>
                <span class="product-price">${escapeHtml(formatPrice(frame.price))}</span>
              </div>
              <p class="product-desc">${escapeHtml(frame.description || 'Stylish optical frame available at OpticLand.')}</p>
              <div class="product-card-footer">
                <button type="button" class="btn btn-primary btn-sm" data-view-id="${escapeHtml(frame.id)}">View Details</button>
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
          const fb = CATEGORY_FALLBACK[found.category] || CATEGORY_FALLBACK.Men;
          window.openProductModal(found, fb);
        }
      });
    });
  }

  async function initFramesPage() {
    const grid = document.getElementById('framesGrid');
    if (!grid) return;

    const params = new URLSearchParams(window.location.search);
    const paramCat = params.get('category');
    const paramQ = params.get('q');

    if (paramCat && ['Men', 'Women', 'Kids', 'Unisex'].includes(paramCat)) {
      activeCategory = paramCat;
    }
    if (paramQ) {
      searchQuery = paramQ;
    }

    const searchInput = document.getElementById('framesSearchInput');
    if (searchInput) {
      searchInput.value = searchQuery;
      searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value;
        renderFrames();
      });
    }

    const filterBtns = document.querySelectorAll('#framesCategoryFilters .filter-pill');
    filterBtns.forEach((btn) => {
      const cat = btn.getAttribute('data-category');
      btn.classList.toggle('active', cat === activeCategory);
      btn.addEventListener('click', () => {
        activeCategory = cat;
        filterBtns.forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        renderFrames();
      });
    });

    try {
      const { data, configured } = await window.OpticSupabase.fetchActiveFrames();
      if (!configured) {
        grid.innerHTML =
          '<div class="empty-state"><h3>Supabase Not Configured</h3><p>Add your Supabase URL and Anon Key in <code>js/config.js</code> to load active frames.</p></div>';
        return;
      }
      allFrames = data;
      renderFrames();
    } catch (err) {
      grid.innerHTML =
        '<div class="empty-state"><h3>Failed to load frames</h3><p>Please check your Supabase setup and try again.</p></div>';
    }
  }

  document.addEventListener('DOMContentLoaded', initFramesPage);
})();

