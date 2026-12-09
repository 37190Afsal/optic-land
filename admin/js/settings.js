/**
 * OPTICLAND Admin - Site Settings Management
 * Loads and updates shop phone, helpline, address, email, and social links.
 */
(function () {
  async function initSettingsPage() {
    const auth = await window.OpticAdmin.requireAdmin();
    if (!auth) return;
    const { client } = auth;

    const form = document.getElementById('settingsForm');
    const alertBox = document.getElementById('settingsAlert');
    const saveBtn = document.getElementById('saveSettingsBtn');

    const shopNameEl = document.getElementById('settingShopName');
    const phoneEl = document.getElementById('settingPhone');
    const helplineEl = document.getElementById('settingHelpline');
    const emailEl = document.getElementById('settingEmail');
    const addressEl = document.getElementById('settingAddress');
    const igEl = document.getElementById('settingInstagram');
    const fbEl = document.getElementById('settingFacebook');
    const ytEl = document.getElementById('settingYoutube');
    const waEl = document.getElementById('settingWhatsapp');

    function showAlert(msg, type = 'success') {
      alertBox.className = `alert-banner ${type}`;
      alertBox.textContent = msg;
    }

    const { data } = await client
      .from('site_settings')
      .select('*')
      .eq('id', 1)
      .maybeSingle();

    const defaults = window.OPTICLAND_CONFIG.DEFAULT_SETTINGS;
    const current = data || defaults;
    const social = current.social_links || defaults.social_links;

    shopNameEl.value = current.shop_name || defaults.shop_name;
    phoneEl.value = current.phone || defaults.phone;
    helplineEl.value = current.helpline || defaults.helpline;
    emailEl.value = current.email || defaults.email;
    addressEl.value = current.address || defaults.address;
    igEl.value = social.instagram || '';
    fbEl.value = social.facebook || '';
    ytEl.value = social.youtube || '';
    waEl.value = social.whatsapp || '';

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      alertBox.className = 'alert-banner';

      saveBtn.disabled = true;
      saveBtn.textContent = 'Saving...';

      try {
        const payload = {
          id: 1,
          shop_name: shopNameEl.value.trim(),
          phone: phoneEl.value.trim(),
          helpline: helplineEl.value.trim(),
          email: emailEl.value.trim(),
          address: addressEl.value.trim(),
          social_links: {
            instagram: igEl.value.trim(),
            facebook: fbEl.value.trim(),
            youtube: ytEl.value.trim(),
            whatsapp: waEl.value.trim()
          }
        };

        const { error } = await client
          .from('site_settings')
          .upsert(payload, { onConflict: 'id' });

        if (error) throw error;
        showAlert('Store settings updated successfully!', 'success');
        window.OpticAdmin.showToast('Settings saved.');
      } catch (err) {
        showAlert(err.message || 'Failed to save settings.', 'error');
      } finally {
        saveBtn.disabled = false;
        saveBtn.textContent = 'Save Settings';
      }
    });
  }

  document.addEventListener('DOMContentLoaded', initSettingsPage);
})();

