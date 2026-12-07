/**
 * OPTICLAND - Public Website Global Logic
 * Handles:
 * - Dark/light theme toggle
 * - Responsive mobile drawer
 * - Navbar search routing
 * - Hydrating store settings from Supabase
 * - Homepage dynamic Frames & Services showcase
 * - Product & Legal modals
 */
(function () {
  const DEFAULT_SERVICES = [
    { name: 'Eye Testing', description: 'Accurate vision testing and prescription assessment with attentive optical specialists.' },
    { name: 'Prescription Glasses', description: 'Single vision, bifocal, and progressive prescription glasses crafted for clear daily sight.' },
    { name: 'Sunglasses', description: 'UV400 protective and stylish polarized sunglasses for driving, travel, and sunny days.' },
    { name: 'Lens Upgrades', description: 'Anti-glare, blue-cut digital protection, photochromic, and high-index thin lens options.' },
    { name: 'Frame Customization', description: 'Personalized frame selection, temple fitting, and nose-pad adjustment for lasting comfort.' },
    { name: 'Contact Lenses', description: 'Comfortable daily and monthly contact lenses with proper fitting guidance and care tips.' }
  ];

  const CATEGORY_DEFAULTS = {
    Men: { img: 'assets/frames/frame-men.jpg', desc: 'Classic & Modern' },
    Women: { img: 'assets/frames/frame-women.jpg', desc: 'Elegant & Trendy' },
    Kids: { img: 'assets/frames/frame-kids.jpg', desc: 'Fun & Comfortable' },
    Unisex: { img: 'assets/frames/frame-unisex.svg', desc: 'For Everyone' }
  };

  function showToast(message) {
    const toast = document.getElementById('toastNotification');
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 3200);
  }
  window.showPublicToast = showToast;

  // 1. Dark / Light Mode Theme
  function initTheme() {
    const saved = localStorage.getItem('opticland-theme') || 'light';
    document.documentElement.setAttribute('data-theme', saved);

    const toggleBtn = document.getElementById('themeToggle');
    if (!toggleBtn) return;

    toggleBtn.addEventListener('click', () => {
      const current = document.documentElement.getAttribute('data-theme') || 'light';
      const next = current === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      localStorage.setItem('opticland-theme', next);
    });
  }

  // 2. Mobile Navigation Drawer
  function initMobileMenu() {
    const btn = document.getElementById('mobileMenuBtn');
    const drawer = document.getElementById('mobileNavDrawer');
    if (!btn || !drawer) return;

    btn.addEventListener('click', () => {
      const isOpen = drawer.classList.toggle('open');
      btn.setAttribute('aria-expanded', String(isOpen));
    });
  }

  // 3. Navbar Search Routing
  function initNavSearch() {
    const forms = document.querySelectorAll('[data-nav-search]');
    forms.forEach((form) => {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const input = form.querySelector('input');
        const query = (input ? input.value : '').trim();
        const target = query
          ? `frames.html?q=${encodeURIComponent(query)}`
          : 'frames.html';
        window.location.href = target;
      });
    });
  }

  // 4. Legal Policy Modal (Privacy & Terms)
  function initLegalModals() {
    const modal = document.getElementById('legalModal');
    const titleEl = document.getElementById('legalModalTitle');
    const bodyEl = document.getElementById('legalModalBody');
    const closeBtn = document.getElementById('closeLegalModal');
    if (!modal || !titleEl || !bodyEl) return;

    const legalContent = {
      privacy: {
        title: 'Privacy Policy — OpticLand',
        html: '<p>OpticLand respects your privacy. Information submitted through our contact form (name, phone number, email address, and message) is used solely by our optical showroom staff to answer your inquiries and assist with eyewear or eye care requests.</p><p style="margin-top:10px;">We do not sell or share customer inquiry details with third-party marketers. For questions, contact us at <strong>hello@opticland.in</strong> or call <strong>9535500007</strong>.</p>'
      },
      terms: {
        title: 'Terms & Conditions — OpticLand',
        html: '<p>This website showcases eyewear frames, sunglasses, and optical services available at OpticLand (Devi Heights, Ammu Rai Complex, Main Road Bellare, Sullia TQ &ndash; 574212).</p><p style="margin-top:10px;">Displayed frames, prices, and lens options are subject to in-store availability and prescription suitability assessed by our optical team. Please visit our showroom or call us to confirm frame availability.</p>'
      }
    };

    document.querySelectorAll('[data-legal]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.getAttribute('data-legal');
        const item = legalContent[key];
        if (!item) return;
        titleEl.textContent = item.title;
        bodyEl.innerHTML = item.html;
        modal.classList.add('open');
        modal.setAttribute('aria-hidden', 'false');
      });
    });

    const closeModal = () => {
      modal.classList.remove('open');
      modal.setAttribute('aria-hidden', 'true');
    };

    if (closeBtn) closeBtn.addEventListener('click', closeModal);
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeModal();
    });
  }

  // 5. Shared Product Quick View Modal
  function initProductModal() {
    const modal = document.getElementById('productModal');
    const closeBtn = document.getElementById('closeProductModal');
    if (!modal) return;

    const closeModal = () => {
      modal.classList.remove('open');
      modal.setAttribute('aria-hidden', 'true');
    };

    if (closeBtn) closeBtn.addEventListener('click', closeModal);
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeModal();
    });
  }

  window.openProductModal = function (product, fallbackImg) {
    const modal = document.getElementById('productModal');
    if (!modal) return;
    const { formatPrice, resolveAssetUrl } = window.OpticSupabase;

    document.getElementById('modalProductImg').src = resolveAssetUrl(product.image_url, fallbackImg);
    document.getElementById('modalProductImg').alt = product.name || 'Eyewear';
    document.getElementById('modalProductCategory').textContent =
      `${product.category || ''}${product.frame_type ? ' • ' + product.frame_type : ''}`;
    document.getElementById('modalProductTitle').textContent = product.name || 'OpticLand Eyewear';
    document.getElementById('modalProductPrice').textContent = formatPrice(product.price);
    document.getElementById('modalProductDesc').textContent =
      product.description || 'Available at OpticLand Showroom, Bellare, Sullia.';

    const waBtn = document.getElementById('modalWhatsappBtn');
    if (waBtn) {
      const phoneDigits = (window.__opticlandPhone || '9535500007').replace(/\D/g, '');
      const fullNumber = phoneDigits.length === 10 ? `91${phoneDigits}` : phoneDigits;
      const msg = encodeURIComponent(`Hello OpticLand, I would like to enquire about "${product.name}" (${product.category}).`);
      waBtn.href = `https://wa.me/${fullNumber}?text=${msg}`;
    }

    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
  };

  // 6. Hydrate Site Settings across Page
  async function hydrateSiteSettings() {
    try {
      const settings = await window.OpticSupabase.fetchSiteSettings();
      if (!settings) return;
      window.__opticlandPhone = settings.phone || '9535500007';

      document.querySelectorAll('[data-setting="shop_name"]').forEach((el) => {
        el.textContent = settings.shop_name || 'OpticLand';
      });
      document.querySelectorAll('[data-setting="phone"]').forEach((el) => {
        el.textContent = settings.phone || '9535500007';
      });
      document.querySelectorAll('[data-setting="address"]').forEach((el) => {
        el.textContent = settings.address || '';
      });
      document.querySelectorAll('[data-setting-tel="phone"]').forEach((el) => {
        el.textContent = settings.phone || '9535500007';
        el.href = `tel:${settings.phone || '9535500007'}`;
      });
      document.querySelectorAll('[data-setting-tel-btn="phone"]').forEach((el) => {
        el.href = `tel:${settings.phone || '9535500007'}`;
      });
      document.querySelectorAll('[data-setting-tel="helpline"]').forEach((el) => {
        el.textContent = settings.helpline || '7022597072';
        el.href = `tel:${settings.helpline || '7022597072'}`;
      });
      document.querySelectorAll('[data-setting-email="email"]').forEach((el) => {
        el.textContent = settings.email || 'hello@opticland.in';
        el.href = `mailto:${settings.email || 'hello@opticland.in'}`;
      });

      const social = settings.social_links || {};
      document.querySelectorAll('[data-social]').forEach((el) => {
        const key = el.getAttribute('data-social');
        if (social[key]) el.href = social[key];
      });
    } catch (err) {
      console.warn('Could not load site_settings:', err.message);
    }
  }

  // 7. Hydrate Home Page Dynamic Frames (4 Category Cards) & Services
  async function hydrateHomePage() {
    const categoryGrid = document.getElementById('homeCategoryGrid');
    const servicesContainer = document.getElementById('homeServicesGrid');
    const { escapeHtml, resolveAssetUrl, getServiceIconSvg } = window.OpticSupabase;

    // Load active frames from Supabase and hydrate the 4 Discover category cards
    if (categoryGrid) {
      try {
        const { data: frames, configured } = await window.OpticSupabase.fetchActiveFrames();
        if (configured && frames.length > 0) {
          ['Men', 'Women', 'Kids', 'Unisex'].forEach((cat) => {
            const catFrames = frames.filter((f) => f.category === cat);
            const imgEl = document.querySelector(`[data-cat-img="${cat}"]`);
            const subEl = document.querySelector(`[data-cat-sub="${cat}"]`);
            if (catFrames.length > 0) {
              if (imgEl && catFrames[0].image_url) {
                imgEl.src = resolveAssetUrl(catFrames[0].image_url, CATEGORY_DEFAULTS[cat].img);
              }
              if (subEl) {
                subEl.innerHTML = `${escapeHtml(CATEGORY_DEFAULTS[cat].desc)} (${catFrames.length}) &rarr;`;
              }
            }
          });
        }
      } catch (err) {
        console.warn('Could not hydrate home frame categories:', err.message);
      }
    }

    // Load active services into the single horizontal Services row
    if (servicesContainer) {
      try {
        const { data: services, configured } = await window.OpticSupabase.fetchActiveServices();
        const items = configured && services.length > 0 ? services : (!configured ? DEFAULT_SERVICES : []);

        if (items.length === 0) {
          servicesContainer.innerHTML =
            '<div class="empty-state"><h3>No Active Services</h3><p>Services added in the Admin Dashboard will appear here.</p></div>';
        } else {
          servicesContainer.innerHTML = items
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
        }
      } catch (err) {
        servicesContainer.innerHTML = DEFAULT_SERVICES.map((srv) => `
          <article class="service-card">
            <div class="service-icon-clean">${getServiceIconSvg(srv.name)}</div>
            <h3>${escapeHtml(srv.name)}</h3>
            <p>${escapeHtml(srv.description)}</p>
          </article>`).join('');
      }
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    initTheme();
    initMobileMenu();
    initNavSearch();
    initLegalModals();
    initProductModal();
    hydrateSiteSettings();
    hydrateHomePage();
  });
})();

