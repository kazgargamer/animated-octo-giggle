(() => {
 const cfg=window.INTORY_CONFIG||{};
 let client=null;
 async function getClient(){if(client)return client;if(!cfg.supabaseUrl||cfg.supabaseUrl.includes("YOUR_PROJECT")||!cfg.supabaseAnonKey||cfg.supabaseAnonKey.includes("YOUR_SUPABASE"))throw Error("Add your Supabase URL and anon/publishable key in config.js first.");if(!window.supabase?.createClient)throw Error("Supabase SDK did not load.");client=window.supabase.createClient(cfg.supabaseUrl,cfg.supabaseAnonKey);return client}
 async function user(){const c=await getClient();const {data,error}=await c.auth.getUser();if(error)throw error;return data.user}
 async function profile(){const u=await user();if(!u)return null;const c=await getClient();const {data,error}=await c.from("profiles").select("*").eq("id",u.id).maybeSingle();if(error)throw error;return data}
 async function signIn(){const c=await getClient();const {error}=await c.auth.signInWithOAuth({provider:"google",options:{redirectTo:location.origin+location.pathname.replace(/login\.html.*/,"")}});if(error)throw error}
 async function signOut(){const c=await getClient();await c.auth.signOut();location.href="../login.html"}
 async function requireRole(role){try{const p=await profile();if(!p){location.href="../login.html";return null}if(role&&p.role!==role){I.toast("This account does not have access to this portal.");setTimeout(()=>location.href="../login.html",1000);return null}return p}catch(e){I.toast(e.message);return null}}
 async function db(){return getClient()}
 window.Auth={getClient,user,profile,signIn,signOut,requireRole,db};
})();
