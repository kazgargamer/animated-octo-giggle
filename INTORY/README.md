# INTORY — examination platform starter

This is a structured, deployable **starter implementation** for the INTORY feature architecture. It includes separate student/teacher pages, a central public configuration file, Supabase schema and RLS policies, authentication, exam creation, student exam listing, answer autosave, objective grading, teacher monitoring, and CSV exports.

## Important security rules

- `config.js` is for **public settings only**: Supabase project URL, Supabase anon/publishable key, app name, logo URL, theme colours, and the teacher email allow-list.
- Never put a Supabase `service_role` key, database password, OAuth client secret, or any private key in `config.js` or any browser file.
- The teacher email allow-list is a UI convenience, **not the security boundary**. The SQL role and RLS policies are the security boundary.
- Do not use a real teacher password in this project. Supabase Auth manages passwords. Enable Google OAuth in Supabase for Gmail sign-in.
- Descriptive answers require teacher marking. Objective results are calculated automatically; publication waits until descriptive questions are marked.

## Folder layout

```text
INTORY/
  config.js
  index.html
  login.html
  assets/css/app.css
  assets/js/common.js
  assets/js/auth.js
  student/...
  teacher/...
  supabase/schema.sql
  supabase/policies.sql
  supabase/functions.sql
```

## 1. Create Supabase project

1. Create a project at https://supabase.com/dashboard.
2. Open **Project Settings → API**.
3. Copy the Project URL and the **anon / publishable** key.
4. Open `config.js` and replace the placeholders.
5. In Supabase **Authentication → Providers**, enable Google.
6. Configure Google OAuth credentials in Google Cloud and add the callback URL shown by Supabase.
7. In Supabase **Authentication → URL Configuration**, add your deployed website URL and local preview URL to the allowed redirect URLs.

## 2. Configure INTORY

Edit `config.js`:

```js
window.INTORY_CONFIG = {
  appName: "INTORY",
  logoUrl: "",
  supabaseUrl: "https://YOUR_PROJECT.supabase.co",
  supabaseAnonKey: "YOUR_SUPABASE_ANON_OR_PUBLISHABLE_KEY",
  teacherEmails: ["teacher@example.com"],
  theme: {
    background: "#000000",
    surface: "#101010",
    text: "#ffffff",
    muted: "#a1a1aa",
    border: "#292929",
    accent: "#ffffff"
  }
};
```

The teacher email is only an allow-list for the interface. After creating the teacher account, promote it using the SQL step below.

## 3. Create database

In Supabase → SQL Editor:
1. Run `supabase/schema.sql`.
2. Run `supabase/policies.sql`.
3. Run `supabase/functions.sql`.

Review the SQL before using real student data. This starter is not a certified high-stakes examination system.

## 4. Create the first teacher

1. Sign in once using the teacher's Google account.
2. In Supabase → Table Editor → `profiles`, find the teacher's row by email.
3. Change `role` from `student` to `teacher`.
4. Add the same email to `teacherEmails` in `config.js`.
5. Sign out and sign in again.

Do not put the teacher password in the config. Google/Supabase Auth handles sign-in.

## 5. Run in GitHub Codespaces

Upload/extract this ZIP in your repository, then run:

```bash
unzip INTORY.zip
cd INTORY
python3 -m http.server 8000
```

In Codespaces, open the **Ports** tab, set port `8000` to **Public** only if you intentionally want public access, then click **Open in Browser**. For initial testing, keep it private.

If your ZIP is named `INTORY-Full-Starter.zip`, use:

```bash
unzip INTORY-Full-Starter.zip
cd INTORY
python3 -m http.server 8000
```

If Python is unavailable, use:

```bash
npx serve .
```

## 6. Deploy

Static hosting can serve the frontend, but Supabase remains the backend. Set the correct production URL in Supabase Auth redirect settings. Never expose private keys.

## Included now

- Student: dashboard, available exams, exam details, waiting room, exam room, review/submit, results, history, performance, profile, support.
- Teacher: dashboard, create exam, question bank, exam management, students, monitoring, waiting room, violations, results, analytics, reports, settings.
- Six question types represented in the schema and question editor.
- Autosave for answers, basic reconnection restore, objective grading, CSV export, status counts, teacher-controlled pause/resume.
- Central public config for branding, theme, Supabase URL/key and teacher email allow-list.

## Not production-complete

Features such as full 500-concurrent-user load capacity, secure server-side timer enforcement, robust real-time proctoring, bulk imports, advanced analytics, file storage policies, scheduled jobs, and full descriptive marking workflow need further implementation and load/security testing. Browser-only code cannot guarantee exam integrity. Do not use this starter for a high-stakes exam without independent security review and load testing.
