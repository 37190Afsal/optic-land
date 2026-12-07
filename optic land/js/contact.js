/**
 * OPTICLAND - Public Contact Form Handler
 * Submits customer inquiries directly into Supabase contact_messages table.
 */
(function () {
  function initContactForms() {
    const forms = document.querySelectorAll('[data-contact-form]');
    forms.forEach((form) => {
      const alertBox = form.querySelector('.form-alert');
      const submitBtn = form.querySelector('button[type="submit"]');

      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (alertBox) {
          alertBox.className = 'form-alert';
          alertBox.textContent = '';
        }

        const formData = new FormData(form);
        const customer_name = (formData.get('customer_name') || '').toString().trim();
        const phone = (formData.get('phone') || '').toString().trim();
        const email = (formData.get('email') || '').toString().trim();
        const message = (formData.get('message') || '').toString().trim();

        if (!customer_name || !phone || !message) {
          if (alertBox) {
            alertBox.className = 'form-alert error';
            alertBox.textContent = 'Please fill in your name, phone number, and message.';
          }
          return;
        }

        const originalText = submitBtn ? submitBtn.textContent : 'Send Message';
        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.textContent = 'Sending...';
        }

        try {
          await window.OpticSupabase.submitContactMessage({
            customer_name,
            phone,
            email,
            message
          });

          form.reset();
          if (alertBox) {
            alertBox.className = 'form-alert success';
            alertBox.textContent = 'Thank you! Your message has been sent to OpticLand. We will contact you shortly.';
          }
          if (window.showPublicToast) {
            window.showPublicToast('Message sent successfully!');
          }
        } catch (err) {
          if (alertBox) {
            alertBox.className = 'form-alert error';
            alertBox.textContent = err.message || 'Could not send message. Please call us directly on 9535500007.';
          }
        } finally {
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = originalText;
          }
        }
      });
    });
  }

  document.addEventListener('DOMContentLoaded', initContactForms);
})();

