(() => {
 const cfg=window.INTORY_CONFIG||{};
 const $=(s,r=document)=>r.querySelector(s);
 const $$=(s,r=document)=>[...r.querySelectorAll(s)];
 function toast(msg){let el=$("#toast");if(!el){el=document.createElement("div");el.id="toast";el.className="toast";document.body.append(el)}el.textContent=msg;el.classList.remove("hidden");setTimeout(()=>el.classList.add("hidden"),2800)}
 function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
 function applyConfig(){const t=cfg.theme||{};for(const [k,v] of Object.entries({bg:t.background,surface:t.surface,raised:t.surfaceRaised,text:t.text,muted:t.muted,border:t.border,accent:t.accent,danger:t.danger,success:t.success,warning:t.warning}))if(v)document.documentElement.style.setProperty("--"+k,v);$$("[data-brand]").forEach(e=>e.textContent=cfg.appName||"INTORY");$$("[data-logo]").forEach(e=>{if(cfg.logoUrl){e.src=cfg.logoUrl;e.classList.remove("hidden")}else e.classList.add("hidden")})}
 function csvDownload(filename,rows){if(!rows?.length){toast("No records to export");return}const keys=Object.keys(rows[0]);const quote=v=>'"'+String(v??"").replace(/"/g,'""')+'"';const csv=[keys.map(quote).join(","),...rows.map(r=>keys.map(k=>quote(r[k])).join(","))].join("\r\n");const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"}));a.download=filename;a.click();URL.revokeObjectURL(a.href)}
 function statusPill(s){const v=String(s||"unknown");const c=["active","submitted","published"].includes(v)?"success":["paused","waiting","draft"].includes(v)?"warning":["disconnected","cancelled"].includes(v)?"danger":"";return `<span class="pill ${c}">${esc(v)}</span>`}
 window.I={$, $$,toast,esc,applyConfig,csvDownload,statusPill,cfg};document.addEventListener("DOMContentLoaded",applyConfig);
})();
