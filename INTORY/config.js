/*
 * INTORY PUBLIC CONFIGURATION
 * Safe for browser use ONLY.
 * Never place service_role keys, DB passwords, OAuth secrets, or private keys here.
 */
window.INTORY_CONFIG = {
  appName: "INTORY",
  tagline: "A focused examination workspace",
  logoUrl: "", // Optional public HTTPS image URL
  supabaseUrl: "https://YOUR_PROJECT.supabase.co",
  supabaseAnonKey: "YOUR_SUPABASE_ANON_OR_PUBLISHABLE_KEY",
  teacherEmails: [
    "teacher@example.com"
  ],
  theme: {
    background: "#000000",
    surface: "#101010",
    surfaceRaised: "#181818",
    text: "#ffffff",
    muted: "#a1a1aa",
    border: "#292929",
    accent: "#ffffff",
    danger: "#ef4444",
    success: "#22c55e",
    warning: "#f59e0b"
  },
  settings: {
    maxStudentsPerExam: 500,
    autosaveIntervalMs: 4000,
    showDemoDataWhenUnconfigured: true
  }
};
