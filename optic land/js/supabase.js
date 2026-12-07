/**
 * OPTICLAND - Shared Supabase Client, Public Queries, Validation & Storage Helpers
 */
(function () {
  const cfg = window.OPTICLAND_CONFIG || {};
  let supabaseClient = null;

  /**
   * Returns true if valid Supabase credentials have been configured.
   */
  function isConfigured() {
    return (
      typeof cfg.SUPABASE_URL === 'string' &&
      cfg.SUPABASE_URL.startsWith('https://') &&
      !cfg.SUPABASE_URL.includes('YOUR_PROJECT_REF') &&
      typeof cfg.SUPABASE_ANON_KEY === 'string' &&
      cfg.SUPABASE_ANON_KEY.length > 20 &&
      !cfg.SUPABASE_ANON_KEY.includes('YOUR_SUPABASE')
    );
  }

  /**
   * Lazily initializes and returns the singleton Supabase JS client.
   */
  function getClient() {
    if (supabaseClient) return supabaseClient;
    if (!window.supabase || !isConfigured()) return null;

    supabaseClient = window.supabase.createClient(
      cfg.SUPABASE_URL,
      cfg.SUPABASE_ANON_KEY
    );
    return supabaseClient;
  }

  /**
   * Escapes user/database strings safely before rendering into HTML.
   */
  function escapeHtml(value) {
    if (value === null || value === undefined) return '';
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /**
   * Formats INR product price if supplied.
   */
  function formatPrice(price) {
    if (price === null || price === undefined || price === '') {
      return 'In-Store Pricing';
    }
    const num = Number(price);
    if (Number.isNaN(num) || num <= 0) return 'In-Store Pricing';
    return '₹' + num.toLocaleString('en-IN', { maximumFractionDigits: 0 });
  }

  /**
   * Converts ISO timestamp into a readable relative time label.
   */
  function formatTimeAgo(dateStr) {
    if (!dateStr) return '';
    const diffMs = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diffMs / 60000);
    if (mins < 1) return 'Just now';
    if (mins < 60) return `${mins} min${mins === 1 ? '' : 's'} ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`;
    const days = Math.floor(hours / 24);
    if (days < 30) return `${days} day${days === 1 ? '' : 's'} ago`;
    return new Date(dateStr).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });
  }

  /**
   * Resolves image paths correctly whether called from root pages or /admin/.
   */
  function resolveAssetUrl(url, fallbackPath) {
    const raw = (url || '').trim();
    if (!raw) return fallbackPath;
    if (raw.startsWith('http://') || raw.startsWith('https://') || raw.startsWith('data:')) {
      return raw;
    }
    const inAdmin = window.location.pathname.includes('/admin/');
    if (inAdmin && !raw.startsWith('../')) {
      return '../' + raw.replace(/^\.?\//, '');
    }
    return raw;
  }

  /**
   * Default SVG icon map for OpticLand confirmed optical services.
   */
  function getServiceIconSvg(serviceName) {
    const name = (serviceName || '').toLowerCase();
    if (name.includes('test')) {
      return '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>';
    }
    if (name.includes('sunglass')) {
      return '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 10h20"/><path d="M4 10v3a3 3 0 0 0 6 0v-3"/><path d="M14 10v3a3 3 0 0 0 6 0v-3"/></svg>';
    }
    if (name.includes('lens') && name.includes('upgrade')) {
      return '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 3v18"/><path d="M3 12h18"/></svg>';
    }
    if (name.includes('custom')) {
      return '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/></svg>';
    }
    if (name.includes('contact')) {
      return '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 4a8 8 0 0 1 8 8"/></svg>';
    }
    return '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="6" cy="15" r="4"/><circle cx="18" cy="15" r="4"/><path d="M14 15a2 2 0 0 0-4 0"/><path d="M2.5 13 5 7"/><path d="M21.5 13 19 7"/></svg>';
  }

  /**
   * Public data fetchers (only return active records via RLS + query filter).
   */
  async function fetchActiveFrames() {
    const client = getClient();
    if (!client) return { data: [], configured: false };
    const { data, error } = await client
      .from('frames')
      .select('*')
      .eq('is_active', true)
      .order('created_at', { ascending: false });
    if (error) throw error;
    return { data: data || [], configured: true };
  }

  async function fetchActiveSunglasses() {
    const client = getClient();
    if (!client) return { data: [], configured: false };
    const { data, error } = await client
      .from('sunglasses')
      .select('*')
      .eq('is_active', true)
      .order('created_at', { ascending: false });
    if (error) throw error;
    return { data: data || [], configured: true };
  }

  async function fetchActiveServices() {
    const client = getClient();
    if (!client) return { data: [], configured: false };
    const { data, error } = await client
      .from('services')
      .select('*')
      .eq('is_active', true)
      .order('created_at', { ascending: true });
    if (error) throw error;
    return { data: data || [], configured: true };
  }

  async function fetchSiteSettings() {
    const client = getClient();
    if (!client) return cfg.DEFAULT_SETTINGS;
    const { data, error } = await client
      .from('site_settings')
      .select('*')
      .eq('id', 1)
      .maybeSingle();
    if (error || !data) return cfg.DEFAULT_SETTINGS;
    return data;
  }

  async function submitContactMessage({ customer_name, phone, email, message }) {
    const client = getClient();
    if (!client) {
      throw new Error('Supabase is not configured yet. Please add your Supabase URL and Anon Key in js/config.js.');
    }
    const { error } = await client.from('contact_messages').insert([
      {
        customer_name: customer_name.trim(),
        phone: phone.trim(),
        email: (email || '').trim(),
        message: message.trim(),
        is_read: false
      }
    ]);
    if (error) throw error;
    return true;
  }

  /**
   * Validates and uploads an image file to Supabase Storage bucket `opticland-products`.
   */
  async function uploadProductImage(file, folder) {
    const client = getClient();
    if (!client) throw new Error('Supabase client is not configured.');

    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml'];
    const maxBytes = 5 * 1024 * 1024; // 5MB

    if (!allowedTypes.includes(file.type)) {
      throw new Error('Invalid file type. Please upload a JPG, PNG, WEBP, or SVG image.');
    }
    if (file.size > maxBytes) {
      throw new Error('Image file is too large. Maximum allowed size is 5MB.');
    }

    const bucket = cfg.STORAGE_BUCKET || 'opticland-products';
    const cleanExt = (file.name.split('.').pop() || 'png').toLowerCase().replace(/[^a-z0-9]/g, '');
    const uniqueName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${cleanExt}`;
    const objectPath = `${folder}/${uniqueName}`;

    const { error: uploadError } = await client.storage
      .from(bucket)
      .upload(objectPath, file, {
        cacheControl: '3600',
        upsert: false
      });

    if (uploadError) throw uploadError;

    const { data } = client.storage.from(bucket).getPublicUrl(objectPath);
    return data.publicUrl;
  }

  /**
   * Removes an unused uploaded image from `opticland-products` if its URL belongs to this bucket.
   */
  async function deleteProductImageByUrl(imageUrl) {
    const client = getClient();
    if (!client || !imageUrl) return;
    const bucket = cfg.STORAGE_BUCKET || 'opticland-products';
    const marker = `/storage/v1/object/public/${bucket}/`;
    const idx = imageUrl.indexOf(marker);
    if (idx === -1) return;

    const objectPath = decodeURIComponent(imageUrl.slice(idx + marker.length));
    if (!objectPath) return;

    await client.storage.from(bucket).remove([objectPath]).catch(() => {});
  }

  window.OpticSupabase = {
    isConfigured,
    getClient,
    escapeHtml,
    formatPrice,
    formatTimeAgo,
    resolveAssetUrl,
    getServiceIconSvg,
    fetchActiveFrames,
    fetchActiveSunglasses,
    fetchActiveServices,
    fetchSiteSettings,
    submitContactMessage,
    uploadProductImage,
    deleteProductImageByUrl
  };
})();

