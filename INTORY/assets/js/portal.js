(() => {
 const esc=I.esc;
 const demo=[{id:"demo-exam",title:"Sample Mathematics Examination",subject:"Mathematics",duration_minutes:60,total_marks:50,status:"published",scheduled_at:new Date(Date.now()+86400000).toISOString()}];
 const demoStudents=[{name:"Sample Student",email:"student@example.com",status:"active",last_seen_at:new Date().toISOString()}];
 async function init(role,file){
  const notice=I.$("#notice"),root=I.$("#page-content");
  I.$("#logout").onclick=()=>Auth.signOut();
  try{
   const p=await Auth.requireRole(role);if(!p)return;
   I.$("#who").textContent=p.full_name||p.email||"Signed in";
   notice.textContent="Signed in securely. Live records will appear when your Supabase project is configured.";
   const c=await Auth.db();
   const {data:exams,error}=await c.from("exams").select("id,title,subject,duration_minutes,total_marks,status,scheduled_at").order("created_at",{ascending:false}).limit(100);
   if(error)throw error;
   const rows=exams||[];
   const isTeacher=role==="teacher";
   if(file==="dashboard.html"){
    if(isTeacher){
      const {data:sessions}=await c.from("exam_sessions").select("status").limit(2000);
      const counts={invited:0,joined:0,waiting:0,active:0,paused:0,submitted:0,disconnected:0};
      (sessions||[]).forEach(x=>{if(counts[x.status]!==undefined)counts[x.status]++});
      root.innerHTML=`<div class="grid">${Object.entries(counts).slice(0,6).map(([k,v])=>`<div class="card"><div class="muted small">${k}</div><div class="stat">${v}</div></div>`).join("")}</div><div class="section-head"><h3>Recent examinations</h3><a class="btn" href="create-test.html">Create test</a></div>${examTable(rows)}`;
    }else{
      const {data:my}=await c.from("exam_assignments").select("exam_id,exams(id,title,subject,duration_minutes,total_marks,status,scheduled_at)").eq("student_id",p.id);
      const assigned=(my||[]).map(x=>x.exams).filter(Boolean);
      root.innerHTML=`<div class="grid"><div class="card"><div class="muted small">Assigned exams</div><div class="stat">${assigned.length}</div></div><div class="card"><div class="muted small">Published results</div><div class="stat">—</div></div></div><h3>Your examinations</h3>${examTable(assigned)}`;
    }
   } else if(file==="available-tests.html"){
    const {data}=await c.from("exam_assignments").select("exam_id,exams(id,title,subject,duration_minutes,total_marks,status,scheduled_at)").eq("student_id",p.id);
    root.innerHTML=examTable((data||[]).map(x=>x.exams).filter(Boolean));
   } else if(file==="create-test.html"){
    root.innerHTML=`<form id="create" class="card form-grid"><div class="field"><label>Exam title</label><input name="title" required></div><div class="field"><label>Subject</label><input name="subject" required></div><div class="field"><label>Duration (minutes)</label><input name="duration" type="number" min="1" value="60" required></div><div class="field"><label>Total marks</label><input name="marks" type="number" min="1" value="50" required></div><div class="field"><label>Scheduled start</label><input name="scheduled" type="datetime-local"></div><div class="field"><label>Attempt limit</label><input name="attempts" type="number" min="1" value="1"></div><div class="field full"><label>Instructions</label><textarea name="instructions"></textarea></div><div class="field"><label><input name="randomize" type="checkbox" style="width:auto"> Randomize questions</label></div><div class="field"><label><input name="negative" type="checkbox" style="width:auto"> Enable negative marking</label></div><div class="field full"><button>Create draft examination</button></div></form>`;
    I.$("#create").onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);const payload={title:f.get("title"),subject:f.get("subject"),duration_minutes:Number(f.get("duration")),total_marks:Number(f.get("marks")),scheduled_at:f.get("scheduled")?new Date(f.get("scheduled")).toISOString():null,attempt_limit:Number(f.get("attempts")),instructions:f.get("instructions"),randomize_questions:f.has("randomize"),negative_marking:f.has("negative"),status:"draft",created_by:p.id};const {error}=await c.from("exams").insert(payload);if(error)I.toast(error.message);else{I.toast("Draft created");e.target.reset()}};
   } else if(file==="question-bank.html"){
    root.innerHTML=`<form id="qform" class="card form-grid"><div class="field"><label>Question type</label><select name="type"><option>mcq</option><option>multiple_correct</option><option>descriptive</option><option>true_false</option><option>fill_blank</option><option>image_based</option></select></div><div class="field"><label>Marks</label><input name="marks" type="number" value="1" min="0"></div><div class="field full"><label>Question text</label><textarea name="body" required></textarea></div><div class="field full"><label>Options (one per line, for option questions)</label><textarea name="options"></textarea></div><div class="field"><label>Correct answer / accepted answer</label><input name="answer"></div><div class="field"><label>Subject</label><input name="subject"></div><div class="field full"><button>Save question to bank</button></div></form><div class="notice">Question bank records are stored separately. Attach questions to an examination in the next setup stage.</div>`;
    I.$("#qform").onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);const {error}=await c.from("questions").insert({created_by:p.id,question_type:f.get("type"),body:f.get("body"),marks:Number(f.get("marks")),options:String(f.get("options")).split("\\n").filter(Boolean),answer_key:f.get("answer"),subject:f.get("subject")});if(error)I.toast(error.message);else I.toast("Question saved")};
   } else if(file==="test-management.html"){
    root.innerHTML=examTable(rows,true);
    root.querySelectorAll("[data-publish]").forEach(b=>b.onclick=async()=>{const {error}=await c.from("exams").update({status:"published"}).eq("id",b.dataset.publish);I.toast(error?error.message:"Exam published");location.reload()});
   } else if(file==="monitoring.html"||file==="waiting-room.html"||file==="violations.html"){
    const {data:sessions,error:se}=await c.from("exam_sessions").select("id,student_id,exam_id,status,last_seen_at,created_at,profiles(full_name,email),exams(title)").order("created_at",{ascending:false}).limit(500);
    if(se)throw se;
    root.innerHTML=`<div class="table-wrap"><table><thead><tr><th>Student</th><th>Exam</th><th>Status</th><th>Last seen</th><th>Teacher controls</th></tr></thead><tbody>${(sessions||[]).map(s=>`<tr><td>${esc(s.profiles?.full_name||s.profiles?.email||s.student_id)}</td><td>${esc(s.exams?.title||"—")}</td><td>${I.statusPill(s.status)}</td><td>${s.last_seen_at?new Date(s.last_seen_at).toLocaleString():"—"}</td><td><div class="actions"><button class="secondary" data-status="paused" data-id="${s.id}">Pause</button><button class="secondary" data-status="active" data-id="${s.id}">Resume</button><button class="secondary" data-status="waiting" data-id="${s.id}">Waiting</button></div></td></tr>`).join("")}</tbody></table></div>`;
    root.querySelectorAll("[data-status]").forEach(b=>b.onclick=async()=>{const {error}=await c.from("exam_sessions").update({status:b.dataset.status}).eq("id",b.dataset.id);I.toast(error?error.message:"Student status updated");location.reload()});
   } else if(file==="reports.html"){
    const {data:sessions}=await c.from("exam_sessions").select("id,student_id,exam_id,status,created_at,last_seen_at").limit(2000);
    root.innerHTML=`<div class="card"><h3>Export examination sessions</h3><p class="muted">Download a CSV file that opens in Excel-compatible spreadsheet software.</p><button id="export">Export sessions CSV</button></div>`;
    I.$("#export").onclick=()=>I.csvDownload("intory-sessions.csv",sessions||[]);
   } else if(file==="students.html"){
    const {data:students}=await c.from("profiles").select("id,full_name,email,role,created_at").eq("role","student").limit(1000);
    root.innerHTML=`<div class="table-wrap"><table><thead><tr><th>Name</th><th>Email</th><th>Role</th></tr></thead><tbody>${(students||[]).map(s=>`<tr><td>${esc(s.full_name||"—")}</td><td>${esc(s.email)}</td><td>${esc(s.role)}</td></tr>`).join("")}</tbody></table></div>`;
   } else if(file==="results.html"){
    const {data:results}=await c.from("results").select("id,student_id,exam_id,marks,total_marks,percentage,status,created_at").limit(1000);
    root.innerHTML=`<div class="table-wrap"><table><thead><tr><th>Student ID</th><th>Marks</th><th>Percentage</th><th>Status</th></tr><tbody>${(results||[]).map(r=>`<tr><td>${esc(r.student_id)}</td><td>${r.marks}/${r.total_marks}</td><td>${r.percentage}%</td><td>${I.statusPill(r.status)}</td></tr>`).join("")}</tbody></table></div>`;
   } else if(file==="analytics.html"){
    const {data:results}=await c.from("results").select("marks,total_marks,percentage");
    const n=results?.length||0,avg=n?results.reduce((a,r)=>a+Number(r.percentage||0),0)/n:0,high=n?Math.max(...results.map(r=>Number(r.percentage||0))):0;
    root.innerHTML=`<div class="grid"><div class="card"><div class="muted">Results</div><div class="stat">${n}</div></div><div class="card"><div class="muted">Average %</div><div class="stat">${avg.toFixed(1)}</div></div><div class="card"><div class="muted">Highest %</div><div class="stat">${high.toFixed(1)}</div></div></div>`;
   } else if(file==="exam-room.html"){
    root.innerHTML=`<div class="notice">Choose an assigned exam from Available Tests, then enter its waiting room. The full attempt workflow is scaffolded; question delivery and secure server timer need the next implementation stage.</div><a class="btn" href="available-tests.html">Available tests</a>`;
   } else if(file==="exam-details.html"||file==="waiting-room.html"||file==="review-submit.html"||file==="history.html"||file==="performance.html"||file==="profile.html"||file==="support.html"||file==="settings.html"){
    root.innerHTML=`<div class="card"><h3>${esc(p.full_name||p.email||"Account")}</h3><p class="muted">${esc(p.email||"")}</p><p>Page access is ready. Connect the relevant exam or profile workflow to enable the remaining controls.</p></div>`;
   } else {
    root.innerHTML=examTable(rows);
   }
  }catch(e){notice.textContent=e.message;root.innerHTML=`<div class="notice">Check your Supabase configuration, SQL setup and account role. See README.md for setup steps.</div>`}
 }
 function examTable(rows,teacher=false){if(!rows?.length)return `<div class="empty">No examinations found.</div>`;return `<div class="table-wrap"><table><thead><tr><th>Examination</th><th>Subject</th><th>Duration</th><th>Marks</th><th>Status</th><th>Action</th></tr></thead><tbody>${rows.map(r=>`<tr><td>${esc(r.title)}</td><td>${esc(r.subject||"—")}</td><td>${r.duration_minutes||"—"} min</td><td>${r.total_marks??"—"}</td><td>${I.statusPill(r.status)}</td><td>${teacher?`<button class="secondary" data-publish="${r.id}">Publish</button>`:`<a class="btn secondary" href="exam-details.html?exam=${encodeURIComponent(r.id)}">Open</a>`}</td></tr>`).join("")}</tbody></table></div>`}
 window.Portal={init};
})();
