# OPTICLAND — Optical Shop Showcase & Admin Dashboard

Complete, responsive optical shop showcase website and secure admin dashboard built with **HTML5, CSS3, Vanilla JavaScript, Supabase (PostgreSQL, Auth, Storage, RLS), and Netlify**.

**Store Information:**
- **Shop Name:** OpticLand (Vision Care Specialist Opticals)
- **Address:** Devi Heights, Ammu Rai Complex, Main Road Bellare, Sullia TQ – 574212
- **Main Contact:** `9535500007`
- **Helpline:** `7022597072`
- **Email:** `hello@opticland.in`

---

## 1. Project Folder Structure

```text
OPTICLAND/
├── index.html                 # Public homepage
├── frames.html                # Dynamic frames catalog (Men, Women, Kids, Unisex)
├── sunglasses.html            # Dynamic sunglasses catalog (Aviator, Wayfarer, Round, Square, Cat-Eye)
├── services.html              # Optical & eye care services page
├── about.html                 # About OpticLand & Why Choose Us
├── contact.html               # Shop details, Call/WhatsApp/Maps & inquiry form
├── admin/
│   ├── index.html             # Session router (/admin -> login or dashboard)
│   ├── login.html             # Secure Supabase Auth admin login
│   ├── dashboard.html         # Dynamic stats, Manage Frames preview, Recent Activity
│   ├── frames.html            # Frames CRUD + image upload
│   ├── sunglasses.html        # Sunglasses CRUD + image upload
│   ├── services.html          # Services CRUD + optional icon upload
│   ├── messages.html          # Contact Messages viewer, mark read/unread, delete
│   ├── settings.html          # Shop phone, helpline, address, email & social links
│   └── js/
│       ├── auth.js            # Route guard, admin_users verification, shared CRUD helper
│       ├── dashboard.js       # Live counts & recent activity
│       ├── manage-frames.js
│       ├── manage-sunglasses.js
│       ├── manage-services.js
│       ├── messages.js
│       └── settings.js
├── css/
│   ├── style.css              # Public design system & dark/light theme
│   ├── responsive.css         # Tablet & mobile breakpoints
│   └── admin.css              # Admin dashboard & login styles
├── js/
│   ├── config.js              # Supabase URL, public anon key & default shop settings
│   ├── supabase.js            # Supabase client, queries, upload & storage delete helpers
│   ├── main.js                # Navbar, theme toggle, search, home dynamic hydration
│   ├── frames.js              # Frames filtering & modal
│   ├── sunglasses.js          # Sunglasses filtering & modal
│   ├── services.js            # Services page loader
│   └── contact.js             # Public inquiry submission to contact_messages
├── assets/
│   ├── logo/                  # Official OpticLand SVG logos (light & white variants)
│   ├── banners/               # Hero, sunglasses banner & about visuals
│   ├── frames/                # Frame category images
│   ├── sunglasses/            # Sunglasses style images
│   └── icons/                 # Favicon SVG
├── supabase/
│   └── schema.sql             # Complete tables, RLS policies, storage bucket & seed data
├── netlify.toml               # Netlify build, redirects & security headers
└── README.md
```

---

## 2. Supabase Project Setup

1. Create a free account and new project at [https://supabase.com](https://supabase.com).
2. Wait for the database to finish provisioning.
3. Open **SQL Editor** in the left sidebar of your Supabase Dashboard.
4. Copy the entire contents of [`supabase/schema.sql`](supabase/schema.sql) and click **Run**.
   - This creates:
     - `public.admin_users` (authoritative admin role table) + `public.is_admin()` security function
     - `public.frames`
     - `public.sunglasses`
     - `public.services`
     - `public.contact_messages`
     - `public.site_settings`
     - Row Level Security (RLS) policies on every table
     - Public Storage bucket `opticland-products` (5MB limit, `jpg/png/webp/svg` allowed) with public read and admin-only upload/update/delete policies
     - Initial store settings, 6 confirmed services, starter frames, and starter sunglasses

---

## 3. Create the First Admin Account (Manual & Secure)

Public signup is intentionally disabled. Create your admin user directly inside Supabase:

1. In Supabase Dashboard, go to **Authentication → Users → Add user → Create new user**.
2. Enter your admin email (e.g., `admin@opticland.in`) and a strong password, check **Auto Confirm User**, and click **Create user**.
3. Copy the newly created user's **User UID** (UUID).
4. Open **SQL Editor** and run:
   ```sql
   insert into public.admin_users (user_id, email, role)
   values ('PASTE-USER-UID-HERE', 'admin@opticland.in', 'admin');
   ```
5. Only users present in `public.admin_users` can log into `/admin` and pass Supabase RLS checks to add/edit/delete products, view messages, upload images, or change settings.

---

## 4. Configure Frontend Keys (`js/config.js`)

1. In Supabase Dashboard, go to **Project Settings → API** (or **Connect**).
2. Copy your **Project URL** (`https://xxxxx.supabase.co`) and **anon public key**.
3. Open [`js/config.js`](js/config.js) and replace:
   ```js
   SUPABASE_URL: 'https://YOUR_PROJECT_REF.supabase.co',
   SUPABASE_ANON_KEY: 'YOUR_SUPABASE_ANON_PUBLIC_KEY',
   ```
4. **Security Rule:** Never put your `service_role` secret key anywhere in frontend code or GitHub.

---

## 5. Run Locally

You can serve the static site locally with Python or VS Code Live Server:

```bash
python -m http.server 8080
```

Then open:
- Public Website: `http://localhost:8080/index.html`
- Admin Login: `http://localhost:8080/admin/login.html`

---

## 6. Upload to GitHub

```bash
git init
git add .
git commit -m "Initial commit: OpticLand website and Supabase admin dashboard"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/opticland-website.git
git push -u origin main
```

---

## 7. Deploy to Netlify

1. Log in to [https://app.netlify.com](https://app.netlify.com) and click **Add new site → Import an existing project**.
2. Connect your GitHub repository (`opticland-website`).
3. Build settings (automatically read from `netlify.toml`):
   - **Build command:** *(leave empty)*
   - **Publish directory:** `.`
4. Click **Deploy site**.
5. In **Supabase → Authentication → URL Configuration**, add your Netlify URL (e.g., `https://opticland.netlify.app`) to **Site URL** and **Redirect URLs**.

---

## 8. Final Testing Checklist

- [ ] **Public Home (`/`):** Sticky navbar, dark/light mode toggle, search bar, hero section, 5 feature highlights, 4 frame category cards (`Men`, `Women`, `Kids`, `Unisex`), sunglasses banner, 6 services loaded from Supabase, About section, Bellare contact details & form, and footer (`Privacy Policy` & `Terms & Conditions` modals).
- [ ] **Frames Page (`/frames.html`):** All active frames load from Supabase; category filter pills and search work; inactive frames do not appear publicly.
- [ ] **Sunglasses Page (`/sunglasses.html`):** All active sunglasses load from Supabase; `Aviator`, `Wayfarer`, `Round`, `Square`, `Cat-Eye` filters and search work.
- [ ] **Contact Form:** Submitting the form inserts a row into `contact_messages` with `is_read = false`. Anonymous visitors cannot read or delete messages.
- [ ] **Admin Security (`/admin`):** Visiting `/admin/dashboard.html` while logged out redirects immediately to `/admin/login.html`. Signing in with a non-admin Supabase Auth user is rejected.
- [ ] **Admin CRUD & Storage:** Adding/editing a frame or sunglasses uploads the image to `opticland-products`, saves the public URL to PostgreSQL, and reflects immediately on the public site; replacing or deleting a product removes the unused storage file.
- [ ] **Contact Messages & Settings:** Admin can view messages, toggle Read/Unread, delete messages, and update shop phone/helpline/address/email/social links reflected on the public site.
- [ ] **Responsive Design:** Verify mobile (`375px`), tablet (`768px`), and desktop (`1280px+`) views have zero horizontal scroll.

