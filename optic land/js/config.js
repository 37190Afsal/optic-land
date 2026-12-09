/**
 * OPTICLAND Configuration
 * ---------------------------------------------------------------------------
 * Replace SUPABASE_URL and SUPABASE_ANON_KEY with values from your Supabase
 * Project Settings -> API.
 *
 * SECURITY NOTICE:
 * Only use the public "anon" key in frontend JavaScript.
 * NEVER expose your Supabase "service_role" key here.
 */
window.OPTICLAND_CONFIG = {
  SUPABASE_URL: 'https://pyxhyhtpkdoyhkozmipk.supabase.co',
  SUPABASE_ANON_KEY: 'sb_publishable_IaYUuQveQID-GHrO0S54Rw_bY5pNCRp',
  STORAGE_BUCKET: 'opticland-products',

  // Fallback shop details used before Supabase settings load
  DEFAULT_SETTINGS: {
    shop_name: 'OpticLand',
    phone: '9535500007',
    helpline: '7022597072',
    address: 'Devi Heights, Ammu Rai Complex, Main Road Bellare, Sullia TQ - 574212',
    email: 'hello@opticland.in',
    social_links: {
      instagram: 'https://instagram.com',
      facebook: 'https://facebook.com',
      youtube: 'https://youtube.com',
      whatsapp: 'https://wa.me/919535500007'
    }
  }
};

