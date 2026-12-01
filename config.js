/* Miale ya Tumaini · config.js
   Project: "Miale ua tumaini" (Supabase, eu-west-1, ref jgnzncnhogxqivqbdqpl). The publishable key is designed to be public.
   Never put the secret or service_role key here. */
window.MT_CONFIG = {
  supabaseUrl: 'https://jgnzncnhogxqivqbdqpl.supabase.co',
  supabaseAnonKey: 'sb_publishable_HJsiiJGpl1p3u1MSJx5IBQ_gKyZ4hsi',
  /* TESTING SWITCH (owner-approved). true opens the admin screens without signing in.
     It is matched by a database switch, so saves really are stored:
       app_config key 'dev_open_admin' = true  (read by public.is_admin())
     Both must be turned off together when sign-in goes live. See ARCHITECTURE.md, "Turning sign-in on". */
  devOpenAdmin: true
};
