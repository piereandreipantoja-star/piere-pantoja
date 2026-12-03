# Portfolio website

Plain HTML, CSS and JavaScript. Supabase stores projects and contact messages. GitHub holds the code. Vercel hosts it.

```
index.html        public portfolio
admin.html        private page to add/edit projects and read messages
styles.css
js/config.js      <- put your details and Supabase keys here
js/app.js
js/admin.js
supabase/schema.sql
vercel.json
```

## 1. Supabase
1. Create a project at supabase.com (region: Southeast Asia / Singapore).
2. SQL Editor → New query → paste `supabase/schema.sql` → Run. If the projects table already exists, run these statements in the SQL Editor to add the project detail and gallery columns:
   ```sql
   alter table public.projects add column if not exists description text;
   alter table public.projects add column if not exists objectives text;
   alter table public.projects add column if not exists problems text;
   alter table public.projects add column if not exists features text[] not null default '{}';
   alter table public.projects add column if not exists gallery text[] not null default '{}';
   ```
3. Authentication → Users → Add user (your email + password, auto confirm).
4. Run this in the SQL Editor so your account can edit projects:
   `insert into public.admins (user_id) select id from auth.users where email = 'you@example.com';`
5. Authentication → Sign In / Providers → turn OFF "Allow new users to sign up" so nobody else can create accounts.
6. Project Settings → API Keys: copy the Project URL and the **publishable** (anon) key.
7. Paste both into `js/config.js`, and edit your name, bio, skills and links. To show your portrait, place an image in the project (for example `images/profile.jpg`) and set `profileImage: "images/profile.jpg"` in `js/config.js`. Add project descriptions, objectives, problems solved, features, and multiple project photos from `/admin.html`.

Never put the `service_role` / secret key in this project.

## 2. Test locally
Open `index.html` with VS Code Live Server (or run `npx serve`). Project cards link to individual detail pages using the project's Supabase ID. Submit the contact form, then log in at `/admin.html`.

## 3. GitHub
```
git init
git add .
git commit -m "Initial portfolio"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/portfolio.git
git push -u origin main
```

## 4. Vercel
1. vercel.com → Add New → Project → import the GitHub repo.
2. Framework Preset: **Other**. Build Command: leave empty. Output Directory: leave empty (root).
3. Deploy.

(This is a static site with no build step, so it doesn't use Vercel environment variables. The publishable key lives in `js/config.js`, which is safe because Row Level Security protects the data.)

## 5. Supabase URL settings
Authentication → URL Configuration:
- Site URL: your Vercel URL, e.g. `https://your-portfolio.vercel.app`
- Redirect URLs: `https://your-portfolio.vercel.app/**` and `http://localhost:3000/**`

## 6. Update later
`git add . && git commit -m "Update" && git push` and Vercel redeploys automatically.
