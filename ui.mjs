import { table, mappedEvents, fetchHospitable } from "./sources.mjs";
import { browserStore, sqliteStore } from "./stores.mjs";
import {
  blank, starterProfiles, guestRef, modelTasks, modelFor, addedDetails,
  home,
  board,
  fields,
  causes,
  causeHints,
  stateLabels,
  aiOutcomes,
  setRule,
  ingest,
  validate,
  attention,
  learnings,
  suggestCategory,
  zoneFor,
  mergeBackup, profileOf, categoriesOf, labelsOf, validateProfile, defaults, priorities, outcomes,
  states, relations, connections, applySelection,
} from "./core.mjs";
const $ = (s) => document.querySelector(s);
const esc = (s) =>
  String(s ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const data = (o) =>
  Object.entries(o)
    .map(([k, v]) => " data-" + k + '="' + esc(v) + '"')
    .join("");
const btn = (a, t, c = "pill", extra = {}) =>
  '<button type="button" class="' +
  c +
  '" data-a="' +
  a +
  '"' +
  data(extra) +
  ">" +
  t +
  "</button>";
const options = (list, v) =>
  list
    .map((x) => {
      const [value, label] = Array.isArray(x) ? x : [x, x];
      return (
        '<option value="' +
        esc(value) +
        '"' +
        (value === v ? " selected" : "") +
        ">" +
        esc(label) +
        "</option>"
      );
    })
    .join("");
const select = (n, label, list, v) =>
  "<label>" +
  label +
  '<select name="' +
  n +
  '">' +
  options(list, v) +
  "</select></label>";
const input = (n, label, v = "", type = "text", req = true) =>
  "<label>" +
  label +
  "<input " +
  (req ? "required " : "") +
  (["owner","routeOwner"].includes(n) ? 'list="members" ' : "") +
  'name="' +
  n +
  '" type="' +
  type +
  '" value="' +
  esc(v) +
  '"></label>';
const panel = (a, b, c = "panel") =>
  '<div class="' + c + '"><h3>' + esc(a) + "</h3><p>" + esc(b) + "</p></div>";
const pics = ["juniper.svg", "birch.svg", "cedar.svg"];
const pic = (src) =>
  '<div class="photo"><img alt="" src="' + esc(src) + '"></div>';
const photoFor = (h, i) => h.photo || pics[i % 3];
const browserZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
const uid = () => crypto.randomUUID();
const tokenKey = "rental-issues-board-hospitable";
const sourceLabel = (s) =>
  s === "AI" ? "AI" : s === "CSV" || s === "JSON" ? "Imported" : "Host";
const kindLabel = {
  hold:"Review requested", release:"Review complete", progress:"Progress draft", receipt:"Update recorded", priority:"Priority",
  report: "Reported",
  closed: "Resolved",
  status: "Moved",
  assign: "Assigned",
  category: "Categorized",
  flag: "Looks resolved",
  reject: "Still open",
  "follow-up": "Follow-up",
  investigating: "Investigating",
  waiting: "Waiting",
  correction: "Note",
  handoff: "Handoff", link: "Issue link",
};
const catClass = (c) => "cat-" + c.toLowerCase().replace(/[^a-z]+/g, "-");
const who = (e) =>
  e.by && e.by !== "Host" ? e.by : e.source === "Hospitable" ? "From guests" : sourceLabel(e.source);
const hosp = (url) => /^https:\/\/my\.hospitable\.com\//.test(url || "");
const extLink = (url, text) =>
  hosp(url)
    ? '<a class="pill ext" href="' + esc(url) + '" target="_blank" rel="noopener">' + esc(text) + " ↗</a>"
    : "";
const shortDay = (t) =>
  t
    ? new Date(String(t).slice(0, 10) + "T12:00:00Z").toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        timeZone: "UTC",
      })
    : "";
const stayDates = (a, b) => {
  const x = shortDay(a),
    y = shortDay(b);
  return x.split(" ")[0] === y.split(" ")[0] ? x + "–" + y.split(" ")[1] : x + "–" + y;
};
const stayText = (s,home=s.home) =>
  [s.guest || guestData.guests?.[guestRef(home,s.id)], stayDates(s.arrival, s.departure), s.platform && s.platform !== "manual" ? s.platform[0].toUpperCase() + s.platform.slice(1) : ""]
    .filter(Boolean)
    .join(" · ");
const clip = (t, n) => {
  const x = String(t || "").replace(/\s+/g, " ").trim();
  return x.length > n ? x.slice(0, n - 1).trimEnd() + "…" : x;
};
const prefs = () => profileOf(active());
const stage = key => labelsOf(active())[key] || stateLabels.resolved;
const categoryOptions = value => [...new Set([...categoriesOf(active()), ...(value ? [value] : [])])];
const guidance = name => {
  const c = prefs().categories.find(x => x.name === name);
  if (!c) return name === causes[0] ? "Choose a category when you know more." : "Retired category";
  return [c.hint, c.owner && "Default owner · " + c.owner, c.minutes && "First check in " + c.minutes + " min"].filter(Boolean).join(" · ");
};
const categoryRow = (c = {}) =>
  '<fieldset class="route"><div class="two">' +
  input("categoryName", "Category", c.name) +
  input("routeOwner", "Default owner", c.owner, "text", false) +
  '</div><div class="two">' +
  input("routeHint", "Guidance", c.hint, "text", false) +
  input("routeMinutes", "Check after (min)", c.minutes, "number", false) +
  '</div>' + btn("removeRoute","Remove category","quiet") + "</fieldset>";
// A setup file can disable AI, but enabling it is a local admin decision.
function readSetup(text,allowAI) {
  let data;
  try { data=JSON.parse(text); }
  catch { throw Error("Choose a JSON setup file saved with Download profile."); }
  if(data && (Array.isArray(data.homes) || Array.isArray(data.events)))
    throw Error("That’s a board backup. Choose Restore a backup to preview your homes and issues.");
  const profile=validateProfile(data);
  return {...profile,ai:allowAI && profile.ai};
}

function reviewSetup(profile){
  const rows=profile.categories.map(c=>'<li><b>'+esc(c.name)+'</b> · '+esc(c.owner || "Assign later")+
    ' · '+(c.minutes ? 'Check in '+c.minutes+' min' : 'Home’s check time')+
    (c.hint?'<br><small>'+esc(c.hint)+'</small>':"")+'</li>').join("");
  modal("Review setup",
    input("brand","Board name",profile.brand)+
    '<p>'+profile.stages.map(esc).join(" → ")+'</p>'+
    '<p>Waiting reasons · '+(profile.waits.map(esc).join(", ") || "None")+'</p>'+
    (rows?'<h3>New reports</h3><ul class="setup-routes">'+rows+'</ul>':'<p>Assign each repair yourself.</p>')+
    '<p>AI tools will be '+(profile.ai?"allowed":"off")+'. Applying these rules won’t connect accounts or send messages.</p>'+
    (live.profile || live.homes.length ? '<p class="warning">This replaces your workflow. Your homes, issues and existing deadlines stay in place.</p>'+
      btn("exportProfile","Save current profile first") : "")+
    '<p>Check the names and times. You can change them in Settings → Workflow.</p>',
    "Apply setup",async f=>{
      await save({...live,profile:validateProfile({...profile,brand:f.brand.trim()})});
      fCat="";
      info("Setup applied");
    });
  dialog.scrollTop=0;
  $("#close").focus({preventScroll:true});
}

function setupFile(){
  if(!managesBoard() || restored || sampleMode) return;
  modal("Use a setup file",
    '<p>Choose a workflow profile to preview the board name, columns and assignments. You can review everything before saving.</p>'+
    '<label>Setup file (.json)<input id="setupFile" type="file" accept=".json"></label>',"",null);
  $("#setupFile").onchange=async e=>{
    const field=e.target, file=field.files[0];
    if(!file) return;
    try{
      const text=await file.text();
      if(!dialog.open || !field.isConnected || field.files[0]!==file) return;
      const profile=readSetup(text,prefs().ai);
      reviewSetup(profile);
    }catch(err){
      if(field.isConnected && dialog.open){field.value="";$(".error").textContent=err.message;}
    }
  };
}
function editProfile(p = prefs()) {
  modal("Board workflow",
    '<div class="flex">'+btn("soloProfile","Solo host")+btn("teamProfile","Operations team")+btn("defaultProfile","Defaults")+'</div>' +
    (sampleMode || restored ? '<p class="warning">Preview only. Switch to your homes to save settings permanently.</p>' : "") +
    '<div class="two">' + input("brand","Board name",p.brand) + input("accent","Brand color",p.accent,"color") + '</div>' +
    '<label class="check"><input name="ai" type="checkbox" ' + (p.ai ? "checked" : "") + '> Allow connected AI tools' + (local ? ' on a server' : '') + '</label>' +
    '<h3>Columns</h3><div class="stages">' + p.stages.map((v,i)=> input("stage"+i,["New","Working","Waiting"][i],v)).join("") + "</div>" +
    input("waits","Waiting reasons, separated by commas",p.waits.join(", "),"text",false) +
    "<h3>Categories and routing</h3><p>Leave the owner blank to assign later. A blank check time uses the home’s rule. Changes apply to new reports. Existing history stays intact.</p>" +
    '<div id="routes">' + p.categories.map(categoryRow).join("") + '</div>' +
    btn("addRoute","+ Add category") +
    '<div class="line">' + '<label>Load profile<input type="file" id="loadProfile" accept=".json"></label></div>',
    "Save workflow", async f => {
      const categories = Array.from(document.querySelectorAll("#routes .route"), row => {
        const val = key => row.querySelector('[name="'+ key +'"]').value.trim();
        const owner = val("routeOwner"), minutes = val("routeMinutes");
        return {name:val("categoryName"),hint:val("routeHint"), ...(owner && {owner}), ...(minutes && {minutes:+minutes})};
      });
      const profile = validateProfile({
        brand:f.brand.trim(),accent:f.accent,ai:!!f.ai,
        stages:states.map((_,i)=>f["stage"+i].trim()),
        waits:f.waits.split(",").map(v=>v.trim()).filter(Boolean), categories,
      });
      await save({...active(),profile});
      fCat = "";
      info(sampleMode || restored ? "Workflow preview updated" : "Workflow saved");
    });
  $("#loadProfile").onchange = async e => {
    const file = e.target.files[0];
    if (!file) return;
    const field=e.target;
    try {
      const text=await file.text();
      if(dialog.open && field.isConnected && field.files[0]===file)
        editProfile(readSetup(text,$("#content [name=ai]").checked));
    } catch(err) {
      if(dialog.open && field.isConnected){field.value="";$(".error").textContent=err.message;}
    }
  };
}
function applyBrand(p) {
  $("#brand").textContent = document.title = p.brand;
  const linear = [1,3,5].map(i => parseInt(p.accent.slice(i,i+2),16)/255)
    .map(n => n <= .04045 ? n/12.92 : ((n+.055)/1.055)**2.4);
  const light = .2126*linear[0]+.7152*linear[1]+.0722*linear[2] > .18;
  const css = document.documentElement.style;
  css.setProperty("--brand",p.accent);
  css.setProperty("--on-brand",light ? "#111" : "#fff");
  css.setProperty("--ink",light ? "color-mix(in srgb, var(--brand) 42%, black)" : p.accent);
}
function triage(name,item) {
  const r = board(active(),name).find(x=>x.item===item);
  if (!r || r.state === "resolved") return;
  const waits = [...new Set([...prefs().waits, r.waitingFor])].filter(Boolean);
  modal("Triage issue", '<p><b>'+esc(item)+'</b> · '+esc(name)+'</p><div class="two">' +
    input("owner","Owner",r.owner,"text",false) + select("severity","Priority",Object.entries(priorities),r.severity) + "</div>" +
    causeSelect("cause",r.cause) + '<div class="two">' +
    select("stage","Column",states.map(st=>[st,stage(st)]),r.state) +
    select("waitingFor","Waiting for",[["","Unspecified"],...waits],r.waitingFor) + "</div>" +
    input("note","Update (optional)","","text",false), "Save changes", async f => {
      const rows = [], owner = f.owner.trim();
      if (owner !== r.owner) rows.push({kind:"assign",owner,note:owner ? "Assigned to "+owner : "Unassigned"});
      if (f.severity !== r.severity) rows.push({kind:"priority",severity:f.severity,note:"Priority changed to "+priorities[f.severity]});
      if (f.cause !== r.cause) rows.push({kind:"category",cause:f.cause,note:"Category set to "+f.cause});
      const waitingFor = f.stage === "waiting" ? f.waitingFor : "";
      if (f.stage === "waiting" && r.state !== "waiting" && waits.length && !waitingFor) throw Error("Choose a waiting reason.");
      if (f.stage !== r.state || waitingFor !== r.waitingFor)
        rows.push({kind:"status",state:f.stage,...(waitingFor && {waitingFor}),note:"Moved to "+stage(f.stage)+(waitingFor ? " · "+waitingFor : "")});
      if (f.note.trim()) rows.push({kind:"correction",note:f.note.trim()});
      if (rows.length) await commit(name,rows.map(row=>({...row,item})),"Issue updated");
    });
  wireHints($("#content"));
  const change = () => { $("[name=waitingFor]").disabled = $("[name=stage]").value !== "waiting"; };
  $("[name=stage]").onchange = change;
  change();
}

const causeSelect = (name, value, label = "Category") =>
  "<label>" +
  label +
  '<select name="' +
  name +
  '" data-hint>' +
  options(categoryOptions(value), value) +
  '</select><small class="hint">' +
  esc(guidance(value)) +
  "</small></label>";
function wireHints(root = document) {
  root.querySelectorAll("select[data-hint]").forEach((sel) => {
    const hint = sel.parentElement.querySelector(".hint");
    const show = () => (hint.textContent = guidance(sel.value));
    sel.addEventListener("change", show);
    show();
  });
}

function sample() {
  const db = blank();
  db.sample = true;
  const names = ["Juniper House", "Orchard Loft", "Pine Cabin"];
  for (const n of names) home(db, n, browserZone);
  setRule(db, "Orchard Loft", 90);
  const base = Math.floor(Date.now() / 60000) * 60000;
  let n = 0;
  const add = (i, item, minutes, kind, note, source = "Manual", more = {}) =>
    ingest(
      db,
      [
        {
          property: names[i],
          id: "sample-" + ++n,
          kind,
          time: new Date(base + minutes * 60000).toISOString(),
          item,
          note,
          coverage: "complete",
          ...more,
        },
      ],
      source,
    );
  add(0, "Hot water", -35, "closed", "Technician verified water temperature");
  add(0, "Hot water", -3, "report", "Guest message: the shower is cold again", "AI", { cause: "Preventable" });
  add(0, "Patio table", -62, "report", "Cleaner noticed a loose leg", "Manual", { coverage: "unknown" });
  add(0, "Coffee maker", -2900, "report", "Guest says the carafe is cracked", "AI", { cause: "Guest caused" });
  add(0, "Coffee maker", -2880, "assign", "Assigned to Sam", "Manual", { owner: "Sam" });
  add(0, "Coffee maker", -2870, "status", "Replacement carafe ordered", "Manual", { state: "waiting" });
  add(0, "Coffee maker", -900, "flag", "The guest stopped mentioning the carafe", "AI");
  add(0, "Coffee maker", -880, "reject", "The replacement carafe has not arrived yet");
  add(1, "Hot water", -130, "report", "Guest message: water takes five minutes to warm up", "AI", { cause: "Unpreventable" });
  add(1, "Hot water", -110, "category", "Category set to Preventable", "Manual", { cause: "Preventable" });
  add(1, "Hot water", -100, "follow-up", "Check the mixing valve", "Manual", { owner: "Sam", due: base + 60 * 60000 });
  add(1, "Wi-Fi", -300, "report", "Guest says the Wi-Fi drops every evening", "AI", { cause: "Communication" });
  add(1, "Wi-Fi", -280, "status", "Internet provider visit booked for Friday", "Manual", { state: "waiting" });
  add(1, "Wi-Fi", -279, "assign", "Assigned to Alex", "Manual", { owner: "Alex" });
  add(1, "Smoke alarm", -4300, "report", "Alarm chirping in the hallway", "Manual", { cause: "Preventable" });
  add(1, "Smoke alarm", -4200, "closed", "Replaced the 9V battery", "Manual", {
    nextTime: "Replace every alarm battery each spring",
    aiOutcome: "No AI involved",
  });
  add(2, "Entry keypad", -400, "report", "Guest message: the door code is rejected", "AI", { cause: "Guidebook overlooked", urgent: true });
  add(2, "Entry keypad", -390, "status", "Sent the backup code", "Manual", { state: "working" });
  add(2, "Entry keypad", -20, "flag", "Guest wrote: we're in, thanks!", "AI");
  add(2, "Hot tub", -3000, "report", "Guest message: the hot tub is cold", "AI", { cause: "Preventable" });
  add(2, "Hot tub", -2900, "closed", "Reset the GFCI breaker. Water back to 102°F", "Manual", {
    nextTime: "Check the GFCI in the utility closet before calling the pool company",
    aiOutcome: "AI helped",
  });
  return db;
}

const local = location.protocol === "file:",
  storageName = "rental-issues-board-v1";
let store,
  live = blank(),
  demo = sample(),
  sampleMode = local && location.hash === "#practice",
  restored = null,
  view = "today",
  focus = null,
  tab = "active",
  listMode = false,
  filtersOpen = !matchMedia("(max-width: 570px)").matches,
  quick = "all",
  q = "",
  fHome = "",
  fOwner = "",
  fCat = "",
  fFrom = "", fTo = "", fWhen = "opened", fWork = "", fOutcome = "", learningHome = "",
  property = "",
  dragging = null,
  appInfo = null,
  guestData = { connected: false, stays: [], signals: [], last: null, quotes: {}, guests: {} },
  healthData = null,
  allSignals = false,
  replyFilter = "",
  section = "";
const expanded = new Set();
const cardKey = (home, item) => home + "\u0000" + item;
const sessionKey = "board-session";
const account = () => appInfo?.user;
const canAccept = r => !account() || sampleMode || restored || account().name === r.owner;
async function request(path,options={}) {
  const token = sessionStorage.getItem(sessionKey);
  const r = await fetch(path,{...options,headers:{...options.headers,...(token && {Authorization:"Bearer "+token})}});
  if (r.status===401 && r.headers.get("WWW-Authenticate")==="Bearer") {
    sessionStorage.removeItem(sessionKey);
    if (appInfo) location.reload();
  }
  return r;
}
async function openInvitation(code,setup,paid){
  const main=$("main"), opening=main.firstElementChild;
  main.innerHTML='<form class="panel signin">'+(setup?
    '<h1>Set up your private board</h1><p>You’ll be the administrator. You can add homes, connect Hospitable and invite your team. '+(paid?'Your hosting subscription is active. Manage billing in Settings.':'No payment or provider account is needed to start.')+'</p>'+
    '<label>Your name<input name="name" autocomplete="name" required maxlength="80"></label><p>Your team will see this name on repairs. The hosting administrator can also access this board.</p>':
    '<h1>Join your team board</h1><p>Only continue if you recognize the person who sent you this link. You’ll get a private key to use each time you sign in.</p>')+
    '<button class="cta" id="acceptInvite">'+(setup?"Create my account":"Accept invitation")+'</button><p role="alert"></p><a href="/">Go to sign in</a></form>';
  return new Promise(resolve=>{
    main.querySelector("form").onsubmit=async e=>{
      e.preventDefault();
      const b=$("#acceptInvite");
      b.disabled=true;
      try{
        const result=await call("/join","POST",{code,paid,name:setup?e.currentTarget.elements.name.value:undefined});
        main.innerHTML='<section class="panel signin"><h1>Welcome, '+esc(result.name)+'</h1>'+
          '<p>Bookmark this page and save this key in your password manager. You’ll need it to sign in again. It appears only once.</p>'+
          '<label>Your private access key<input readonly id="newMemberKey" autocomplete="off" value="'+esc(result.key)+'"></label>'+
          '<button id="copyMemberKey">Copy key</button><p role="status"></p>'+
          '<button id="finishJoin" class="cta">I saved my key. Open board</button><p role="alert"></p></section>';
        $("#copyMemberKey").onclick=()=>copyPrivate($("#newMemberKey"),main.querySelector('[role="status"]'));
        $("#finishJoin").onclick=async e=>{
          const go=e.currentTarget;
          go.disabled=true;
          try{
            const {token}=await call("/login","POST",{key:result.key});
            sessionStorage.setItem(sessionKey,token);
            const data=await get("/info");
            main.replaceChildren(opening);
            resolve(data);
          }catch(err){go.disabled=false;main.querySelector('[role="alert"]').textContent=err.message;}
        };
      }catch(err){
        b.disabled=false;
        main.querySelector('[role="alert"]').textContent=err.message;
      }
    };
  });
}
async function copyPrivate(field,status){
  try {
    await navigator.clipboard.writeText(field.value);
    status.textContent="Copied. Keep it private.";
  }catch{
    field.select();
    status.textContent="Copy the selected text.";
  }
}

// Opening a private link in an existing sign-in tab only changes its fragment.
if(!local)window.addEventListener("hashchange",()=>{
  if(/^#(?:start|join|paid)-[\w-]{43}$/.test(location.hash))location.reload();
});
async function signIn() {
  const paid=location.hash.startsWith("#paid-");
  const setup=paid||location.hash.startsWith("#start-");
  const invite=setup?location.hash.slice(paid?6:7):location.hash.startsWith("#join-")?location.hash.slice(6):"";
  if(invite)history.replaceState(null,"",location.pathname);
  const r = await request("/info");
  if(invite && r.status===401)return openInvitation(invite,setup,paid);
  if(invite && r.ok) {
    $("main").innerHTML='<section class="panel signin"><h1>Already signed in</h1><p>Open the invitation in a private window to join as someone else.</p><a href="/">Return to my board</a></section>';
    return new Promise(()=>{});
  }
  if (r.ok) return r.json();
  if (r.status!==401) throw Error("Cannot open board");
  const opening = $("main").firstElementChild;
  $("main").innerHTML = '<form class="panel signin"><h1>Open your team board</h1><p>Use the private key you saved when you joined or the key your administrator gave you. You don’t need to create a password.</p>' +
    '<label>Access key<input type="password" name="key" required autocomplete="current-password"></label>' +
    '<button class="cta">Sign in</button><p role="alert"></p><details><summary>Where do I find my key?</summary><p>Ask the person who invited you for a new invitation if you lost your key. If you received a key file, open it as text and copy the entire line. Your Hospitable and AI keys won’t work here.</p></details></form>';
  return new Promise(resolve=>{
    const form = $(".signin");
    form.onsubmit = async e=>{
      e.preventDefault();
      const button = form.querySelector("button");
      button.disabled = true;
      try {
        const {token} = await call("/login","POST",{key:form.elements.key.value.trim()});
        sessionStorage.setItem(sessionKey,token);
        const result = await get("/info");
        form.replaceWith(opening);
        resolve(result);
      } catch (err) {
        form.querySelector('[role="alert"]').textContent = err.message;
        form.elements.key.select();
        button.disabled = false;
      }
    };
  });
}
try {
  // Portable imports are one-time. Retire only the legacy token for this file.
  if (local) localStorage.removeItem(tokenKey);
  else appInfo = await signIn();
  store = local ? browserStore(localStorage, storageName) : sqliteStore(request);
  const raw = await store.read();
  if (raw) live = validate(JSON.parse(raw));

} catch {
  document.querySelector("main").textContent =
    "Cannot read the workspace. Reopen the original file or restart the app. Existing data has not been overwritten.";
  throw Error("Storage unavailable");
}
async function get(path) {
  const r = await request(path);
  const out = await r.json().catch(() => ({}));
  if (!r.ok) {
    const err = Error(out.error || "Something went wrong (" + r.status + ").");
    err.status = r.status;
    throw err;
  }
  return out;
}
async function call(path, method = "POST", payload = {}, signal) {
  if (restored && method!=="GET" && path!=="/logout") throw Error("Leave the backup preview first.");
  const r = await request(path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload), signal,
  });
  const out = await r.json().catch(() => ({}));
  if (!r.ok) {
    const err = Error(out.error || "Something went wrong (" + r.status + ").");
    err.status = r.status;
    throw err;
  }
  return out;
}
// Guest stays and signals come from the app's background Hospitable sync.
async function loadGuest() {
  if (local) return false;
  try {
    const next = await get("/guest");
    const changed = JSON.stringify(next) !== JSON.stringify(guestData);
    guestData = next;
    return changed;
  } catch {
    return false;
  }
}
async function loadHealth() {
  if (local) return false;
  try {
    const next = await get("/health");
    const plain = (h) => JSON.stringify(h && { ...h, report: undefined });
    const changed = plain(next) !== plain(healthData);
    healthData = next;
    return changed;
  } catch {
    return false;
  }
}
if (!local) {
  // Older versions kept the Hospitable token in this browser. The app now keeps it on disk.
  const old = !account() && localStorage.getItem(tokenKey);
  if (old)
    // Forget it here only once the app has saved it, so a failed move can try again next time.
    call("/hospitable/token", "PUT", { token: old })
      .then(() => localStorage.removeItem(tokenKey))
      .catch(() => {});
  // The first render already uses guest data that arrives before setup ends.
  loadGuest().then((changed) => changed && !$("header").hidden && !dialog.open && render());
}
const signalsFor = () => (sampleMode || restored || local ? [] : guestData.signals);
const staysAt = (name) => (sampleMode || restored ? [] : guestData.stays.filter((s) => s.home === name));
function stayNow(name, t = Date.now()) {
  const list = staysAt(name);
  return (
    list.find((s) => Date.parse(s.arrival) <= t && Date.parse(s.departure) >= t) ||
    list.find((s) => Date.parse(s.arrival) > t)
  );
}
const eventStay = (s) =>
  s &&
  Object.fromEntries(
    ["id", "code", "arrival", "departure", "thread", "platform"]
      .filter((k) => typeof s[k] === "string" && s[k])
      .map((k) => [k, s[k]]),
  );
const active = () => restored || (sampleMode ? demo : live);
const now = () => Date.now();
const homeOf = (name) => active().homes.find((x) => x.name === name);
const current = () => homeOf(property);
const rule = () => current().rules.at(-1);
const date = (t, zone = current()?.zone || browserZone) =>
  new Intl.DateTimeFormat("en-US", {
    timeZone: zone,
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(t));
function ago(t) {
  const m = Math.max(0, Math.round((now() - Date.parse(t)) / 60000));
  if (m < 60) return m + " min";
  if (m < 2880) return Math.round(m / 60) + " h";
  return Math.round(m / 1440) + " d";
}
let toastTimer;
function info(t) {
  $("#msg").textContent = t;
  clearTimeout(toastTimer);
  if (t) toastTimer = setTimeout(() => ($("#msg").textContent = ""), 3500);
}
async function save(next,restore = false) {
  if (validate(next).sample && !restored && !sampleMode)
    throw Error("Sample records cannot be saved to My homes.");
  if (restored) restored = next;
  else if (sampleMode) demo = next;
  else {
    try {
      next = (await store.write(next,restore)) ?? next;
    } catch (err) {
      if (await refresh()) {
        picked.clear();
        choosing = false;
        render();
      }
      throw /changed/.test(err.message)
        ? Error("The board changed. Close this form and reopen it to review the latest information.")
        : err;
    }
    live = next;
  }
}
async function refresh() {
  if (sampleMode || restored) return false;
  const raw = await store.poll().catch(() => null);
  if (!raw) return false;
  live = validate(JSON.parse(raw));
  return true;
}
const dialog = $("dialog");
function modal(title, body, label, action) {
  const reviewed = active();
  $("#title").textContent = title;
  $("#content").inert=false;
  $("#content").innerHTML = body;
  $(".error").textContent = "";
  const submit = $("#submit");
  submit.hidden = !action;
  submit.textContent = label;
  submit.disabled = false;
  $("form").onsubmit = async (e) => {
    e.preventDefault();
    if (!action || submit.disabled) return;
    submit.disabled = true;
    const formAction = e.target.onsubmit;
    try {
      if (reviewed !== active()) throw Error("The board changed. Close this form and reopen it to review the latest information.");
      const done = await action(Object.fromEntries(new FormData(e.target)));
      if (done !== false && dialog.open && $("form").onsubmit===formAction) {
        dialog.close();
        render();
      }
    } catch (err) {
      if(dialog.open && $("form").onsubmit===formAction) $(".error").textContent = err.message;
    } finally {
      if($("form").onsubmit===formAction) submit.disabled = false;
    }
  };
  if (!dialog.open) dialog.showModal();
}
$("#close").onclick = () => dialog.close();
function go(v) {
  view = v;
  render();
  const target = v === "settings" && section && $("#s-" + section);
  if (target) {
    target.scrollIntoView();
    target.focus({ preventScroll: true });
  } else window.scrollTo(0, 0);
}
const items = () => attention(active(), true);
const selected = () => {
  const h = homeOf(focus?.home);
  const r = h && board(active(), h.name).find((x) => x.item === focus.item);
  return r && { ...r, home: h.name, zone: h.zone };
};
const due = (r) =>
  r.due
    ? (r.due <= now() ? "Overdue · " : "Check · ") + date(r.due, r.zone)
    : stage(r.state);
const stateText = (r) =>
  (r.urgent ? priorities[r.severity] + " · " : "") +
  (r.state === "new" && r.status !== "New" ? r.status : stage(r.state));
const nextTime = (name, item) => {
  const last = active()
    .events.filter((e) => e.property === name && e.item === item)
    .map((e) => Date.parse(e.time));
  return new Date(Math.max(now(), ...last.map((t) => t + 1))).toISOString();
};
async function commit(name, rows, msg) {
  const db = structuredClone(active());
  const events = rows.map((r) => ({
    property: name,
    id: uid(),
    coverage: "complete",
    time: nextTime(name, r.item),
    ...r,
  }));
  let t = Date.parse(events[0].time);
  for (const e of events) e.time = new Date(t++).toISOString();
  if (!ingest(db, events, "Manual")) throw Error("This event already exists.");
  await save(db);
  if (msg) info(msg);
}

function matches(r) {
  if (fHome && r.home !== fHome) return false;
  if (fOwner === "-" ? r.owner : fOwner && r.owner !== fOwner) return false;
  if (fCat && r.cause !== fCat) return false;
  if (fFrom || fTo) {
    const time = fWhen === "opened" ? r.opened || r.events[0].time :
      fWhen === "due" ? r.due : fWhen === "closed" ? r.resolution?.time : r.events.at(-1).time;
    if (!time) return false;
    const day = new Intl.DateTimeFormat("sv-SE", {timeZone:r.zone,year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date(time));
    if ((fFrom && day < fFrom) || (fTo && day > fTo)) return false;
  }
  if (r.state === "resolved") {
    if (fOutcome && (r.resolution?.outcome || "resolved") !== fOutcome) return false;
  } else {
    if (fWork === "held" && !r.hold) return false;
    if (fWork === "drafts" && !r.drafts.length) return false;
    if (fWork === "urgent" && !r.urgent) return false;
    if (fWork === "overdue" && !(r.due && r.due <= now())) return false;
    if (fWork === "pending" && (!r.owner || r.handoff || r.hold || r.flag)) return false;
    if (fWork === "accepted" && !r.handoff) return false;
    if (fWork === "old" && (!r.opened || now() - Date.parse(r.opened) < 15*86400000)) return false;
    if (fWork.startsWith("wait:") && r.waitingFor !== fWork.slice(5)) return false;
  }
  return [r.item, r.home, r.owner, r.cause, r.waitingFor, r.stay?.code, guestData.guests?.[guestRef(r.home,r.stay?.id)], r.report?.source, r.resolution?.method, ...r.events.map((e) => e.note)]
    .join(" ")
    .toLowerCase()
    .includes(q.toLowerCase());
}

// Clicking a card opens its context in place.
let choosing = false;
const picked = new Set();
const isPicked = r => picked.has(cardKey(r.home,r.item));
function reviewGroup() {
  const group = attention(active()).filter(isPicked);
  if (!group.length || group.length!==picked.size) return info("Review your selection again.");
  const titles = group.map((r,i)=>[String(i),r.home+" · "+r.item]);
  const actions = [["owner","Reassign"],["status","Change status"],["close","Close as resolved"]];
  if (group.length>1) actions.unshift(["link","Link issues"]);
  const drafts = group.reduce((n,r)=>n+r.drafts.length,0);
  modal(group.length+" selected",
    "<ul>"+titles.map(([,t])=>"<li>"+esc(t)+"</li>").join("")+"</ul>"+
    select("action","Action",actions,actions[0][0])+'<div id="groupFields"></div>'+
    '<label><span id="groupNote"></span><textarea name="reason" maxlength="1000"></textarea></label>',
    "Apply changes",async f=>{
      const next = structuredClone(active());
      applySelection(next,group,f,now());
      await save(next);
      picked.clear();
      choosing = false;
      info("Updated "+group.length);
    });
  const action = $('#content [name="action"]');
  action.onchange = ()=>{
    const close = action.value==="close";
    $("#groupFields").innerHTML = action.value==="link"
      ? select("anchor","Connect each issue to",titles,"0")+
        select("relation","Relationship",[["","Choose a relationship"],...Object.entries(relations)],"")+
        "<p>Each issue keeps its own history and status.</p>"
      : action.value==="owner" ? input("owner","New owner (leave blank to unassign)","","text",false)
      : action.value==="status" ? select("state","New status",[["","Choose a status"],...states.map(s=>[s,stage(s)])],"")+
        '<div id="groupWait"></div>'
      : drafts ? '<p class="warning">Closing removes '+drafts+' pending updates from the queue. Their text stays in history.</p>' : "";
    $("#groupNote").textContent = close ? "How did you verify the fix for all selected issues?" : "Internal note (optional)";
    $('#content [name="reason"]').required = close;
    $("#submit").textContent = close ? "Close selected issues" : action.value==="link" ? "Save links" : "Apply changes";
    const state = $('#content [name="state"]');
    if (state) state.onchange = ()=>{
      $("#groupWait").innerHTML = state.value==="waiting" && prefs().waits.length
        ? select("waitingFor","Waiting for",[["","Choose a reason"],...prefs().waits],"") : "";
      const wait = $('#content [name="waitingFor"]');
      if (wait) wait.required = true;
    };
  };
  action.onchange();
}

function kcard(r) {
  const red = r.urgent || (r.due && r.due <= now());
  const open = expanded.has(cardKey(r.home, r.item));
  const ids = { home: r.home, item: r.item };
  return (
    '<article class="kcard' +
    (open ? " open" : "") +
    '" draggable="true"' +
    data(ids) +
    '><div class="ktop">' +
    (choosing ? '<input type="checkbox" class="pick" data-a="pick" aria-label="Select '+esc(r.home+" · "+r.item)+'"'+data(ids)+(isPicked(r) ? " checked" : "")+'>' : "") +
    (red ? '<span class="dot red"></span>' : "") +
    '<button type="button" class="ktitle" data-a="expand" aria-expanded="' +
    open +
    '"' +
    data(ids) +
    ">" +
    esc(r.item) +
    "</button>" +
    btn("detail", "Open", "kopen", ids) +
    (choosing ? "" : btn("move", "⋮⋮", "grip", ids).replace("<button", '<button aria-label="Move issue"')) +
    "</div><small>" +
    esc(r.home) +
    " · " +
    esc(r.owner || "Unassigned") +
    "</small>" +
    (r.report?.signal && guestData.quotes?.[guestRef(r.home,r.report.signal)] ? '<p class="excerpt">“'+esc(clip(guestData.quotes[guestRef(r.home,r.report.signal)],120))+'”</p>' : "") +
    (r.due && r.due > now() ? '<small class="deadline">Check by '+esc(date(r.due,r.zone))+'</small>' : "") +
    (r.stay ? '<small class="kstay">' + esc(stayText(r.stay,r.home)) + "</small>" : "") +
    '<div class="chips"><span class="chip ' +
    catClass(r.cause) +
    '">' +
    esc(r.cause) +
    "</span>" +
    (listMode ? '<span class="chip">'+esc(stage(r.state))+'</span>' : "") +
    (r.severity !== "normal" ? '<span class="chip '+r.severity+'">'+priorities[r.severity]+'</span>' : "") +
    (r.waitingFor ? '<span class="chip pending">'+esc(r.waitingFor)+'</span>' : "") +
    (r.hold ? '<span class="chip pending">Review hold</span>' : "") +
    (connections(r).length ? '<span class="chip">Linked</span>' : "") +
    (r.drafts.length ? '<span class="chip">Update pending</span>' : "") +
    (r.handoff ? '<span class="chip flag">Accepted</span>' : "") +
    (r.due && r.due <= now() ? '<span class="chip high">Overdue</span>' : "") +
    (r.ai ? '<span class="chip ai">' + esc(r.reporter && r.reporter !== "Host" ? r.reporter : "AI") + "</span>" : "") +
    (r.guest ? '<span class="chip guest">Guest</span>' : "") +
    (r.flag ? '<span class="chip flag">Looks resolved</span>' : "") +
    '<span class="age">' +
    esc(ago(r.opened || r.events[0].time)) +
    "</span></div>" +
    (open ? kbody(r) : "") +
    "</article>"
  );
}
function kbody(r) {
  const ids = { home: r.home, item: r.item };
  const zone = homeOf(r.home)?.zone;
  const report = r.report || r.events[0];
  // The newest real update, skipping the automatic "Assigned to" and "Category set" lines.
  const latest = [...r.events]
    .reverse()
    .find((e) => e !== report && e.note && !["report", "assign", "category", "link"].includes(e.kind));
  return (
    '<div class="kbody"><p class="quote">' +
    esc(clip(report.note + (guestData.quotes?.[guestRef(r.home,report.signal)] ? ": “" + guestData.quotes[guestRef(r.home,report.signal)] + "”" : ""), 260)) +
    "<small>" +
    esc(who(report)) +
    " · " +
    esc(date(report.time, zone)) +
    "</small></p>" +
    (latest
      ? '<p><b>Latest</b> ' + esc(clip(latest.note, 180)) + " <small>" + esc(ago(latest.time)) + " ago · " + esc(who(latest)) + "</small></p>"
      : "") +
    (r.stay
      ? '<p><b>Stay</b> ' + esc(stayText(r.stay,r.home)) + (r.stay.code ? " · " + esc(r.stay.code) : "") + " " + extLink(r.stay.thread, "Open booking") + "</p>"
      : "") +
    "<p><b>" +
    esc(r.cause) +
    '</b> <small class="inline">' +
    esc(guidance(r.cause)) +
    "</small></p>" +
    (r.due ? "<p><b>" + (r.due <= now() ? "Overdue" : "Check by") + "</b> " + esc(date(r.due, zone)) + "</p>" : "") +
    '<div class="seg" role="group" aria-label="Column">' +
    states
      .map(
        (st) =>
          '<button type="button" data-a="setState" aria-pressed="' +
          (r.state === st) +
          '"' +
          data({ ...ids, state: st }) +
          ">" +
          esc(stage(st)) +
          "</button>",
      )
      .join("") +
    '</div><div class="flex">' +
    (r.flag ? btn("reviewFlag","Review fix","pill",ids) : "") +
    btn("triage","Triage","pill",ids) +
    btn("cardFollow","Follow up","pill",ids) +
    (r.owner && !r.handoff && canAccept(r) ? btn("accept","Record acceptance","pill",{...ids,owner:r.owner}) : "") +
    btn("cardNote", "Add note", "pill", ids) +
    btn("cardResolve", "Resolve…", "pill", ids) +
    btn("detail", r.hold || r.drafts.length ? "Review & updates ›" : "Full issue ›", "pill", ids) +
    "</div></div>"
  );
}

const needsReplyCheck=x=>x.kind==="message" && (!x.hostMessage || x.hostSource!=="host");
function replyContext(x){
  if(x.kind!=="message") return "";
  if(x.hostMessage===undefined) return "Reply history unavailable. Check the booking.";
  if(!x.hostMessage) return "No later host message in this sync. Scheduled messages don’t count.";
  const when="Later host message "+esc(ago(x.hostMessage))+" ago";
  if(x.hostSource==="host") return when+". Check what’s still needed.";
  return when+(x.hostSource==="service" ? " from a connected service." : ", possibly automatic.")+
    " Check whether someone still needs to follow up.";
}
function signalCard(x) {
  return (
    '<article class="signal"><div class="stext"><b>' +
    esc(x.topic) +
    "</b><small>" +
    esc(x.home) +
    (x.stay ? " · " + esc(stayText(x.stay)) : "") +
    " · " +
    esc(ago(x.at)) +
    ' ago</small><p class="quote">“' +
    esc(x.excerpt) +
    '”</p><small>' +
    esc(x.why) +
    '</small>' + (x.kind==="message" ? '<p class="'+(needsReplyCheck(x)?"warning":"")+'">'+replyContext(x)+'</p>' : "") +
    '</div><div class="flex">' +
    btn("addSignal", "Add to board", "cta small", { id: x.id }) +
    btn("dismissSignal", "Not an issue", "pill", { id: x.id }) +
    (x.stay ? extLink(x.stay.thread, "Open booking") : "") +
    "</div></article>"
  );
}
function guestPanel() {
  const list = signalsFor().filter((x) => !fHome || x.home === fHome);
  if (!list.length) return "";
  const group=x=>x.kind!=="message"?"":x.hostMessage===null?"none":
    !x.hostMessage || !["host","service"].includes(x.hostSource)?"check":x.hostSource;
  const groups=[["none","No later message"],["service","Connected service"],["check","Check the booking"],["host","Later host message"]]
    .map(([key,label])=>[key,label,list.filter(x=>group(x)===key).length]).filter(([, ,count])=>count);
  if(!groups.some(([key])=>key===replyFilter)) replyFilter="";
  const filtered=list.filter(x=>!replyFilter || group(x)===replyFilter || x.kind==="alert");
  const pinned=x=>needsReplyCheck(x) || x.kind==="alert";
  filtered.sort((a,b)=>Number(pinned(b))-Number(pinned(a)));
  const shown = allSignals || replyFilter ? filtered : filtered.slice(0, Math.max(3,filtered.filter(pinned).length));
  return (
    '<section class="panel guest" id="guest"><h3>From guests · ' +
    list.length +
    "</h3><p>Possible problems found in guest messages, reviews and Hospitable alerts. Add the real ones to the board.</p>" +
    (guestData.last?.status==="ok" && guestData.last.finished ? "<p><small>Last checked "+esc(date(guestData.last.finished))+"</small></p>" :
      guestData.last?.status==="error" ? "<p>Last check failed. Open the booking for current messages.</p>" : "") +
    (groups.length && groups[0][2]<list.length ? '<label>Show<select id="replyFilter">'+
      options([["","All guest reports"],...groups.map(([key,label,count])=>[key,label+" ("+count+")"])],replyFilter)+
      '</select></label>'+(replyFilter && list.some(x=>x.kind==="alert")?'<small>Booking alerts stay visible.</small>':"") : "") +
    shown.map(signalCard).join("") +
    (!replyFilter && (allSignals || shown.length < list.length) ? btn("moreSignals", allSignals ? "Show fewer" : "Show all " + list.length) : "") +
    "</section>"
  );
}

function boardView(db) {
  const all = items();
  const open = all.filter((r) => r.state !== "resolved");
  const lessons = learnings(db);
  const learningLabel = prefs().ai ? "AI learning" : "Lessons";
  const counts = {
    open: open.length,
    new: open.filter((r) => r.state === "new").length,
    flagged: open.filter((r) => r.flag).length,
    unsorted: open.filter((r) => r.cause === causes[0]).length,
    resolved: all.filter(r=>r.state === "resolved" && (!r.resolution?.outcome || r.resolution.outcome === "resolved")).length,
    closed: all.length - open.length,
  };
  const tile = (key, label, value, warn, target) =>
    '<button type="button" class="tile' +
    (warn && value ? " warn" : "") +
    '" data-a="tile"' +
    data({ quick: key, tab: target }) +
    ' aria-pressed="' +
    ((target === tab && target !== "active") ||
    (tab === "active" && target === "active" && quick === key)
      ? "true"
      : "false") +
    '"><strong>' +
    value +
    "</strong><span>" +
    label +
    "</span></button>";
  let html =
    '<div class="lead board-head" id="overview" tabindex="-1"><h1>Board</h1><div class="flex">' +
    (tab === "active" && account()?.role!=="viewer" && !choosing ? btn("choose","Select issues") : "") +
    (tab === "active" ? btn("layout",listMode ? "Columns" : "List view") + btn("urgent",open.filter(r=>r.urgent).length+" urgent", "pill" + (fWork === "urgent" ? " chosen" : "")) +
      btn("overdue", open.filter(r=>r.due && r.due <= now()).length+" overdue","pill"+(fWork === "overdue" ? " chosen" : "")) : "") +
    '</div></div><div class="tiles">' +
    tile("all", "Open issues", counts.open, false, "active") +
    tile("new", esc(stage("new")), counts.new, true, "active") +
    tile("flagged", "Looks resolved", counts.flagged, true, "active") +
    tile("unsorted", "Uncategorized", counts.unsorted, true, "active") +
    tile("all", "Resolved", counts.resolved, false, "resolved") +
    tile("all", learningLabel, lessons.length, false, "learning") +
    '</div><div class="tabs" role="tablist">' +
    [
      ["active", "Active board (" + counts.open + ")"],
      ["resolved", "All closed (" + counts.closed + ")"],
      ["learning", learningLabel + " (" + lessons.length + ")"],
    ]
      .map(
        ([k, t]) =>
          '<button type="button" role="tab" data-a="tab" data-tab="' +
          k +
          '" aria-current="' +
          (tab === k) +
          '">' +
          t +
          "</button>",
      )
      .join("") +
    "</div>";
  if (!sampleMode && !restored && !local && guestData.connected &&
      (guestData.last?.status === "error" || (guestData.last?.finished && now()-Date.parse(guestData.last.finished)>20*60000 && !guestData.syncing)))
    html += '<div class="warning">Guest checks may be out of date. '+btn("health","Check sync")+'</div>';
  if (tab === "learning")
    return (
      html +
      '<select id="learningHome" aria-label="Filter lessons by home">'+options([["","All homes"],...db.homes.map(h=>h.name)],learningHome)+'</select>' +
      (lessons.filter(l=>!learningHome || l.home === learningHome)
        .map(
          (l) =>
            '<button class="row" data-a="detail"' +
            data({ home: l.home, item: l.item }) +
            '><b><span class="kicker">' +
            esc(l.type) +
            "</span> " +
            esc(l.item) +
            "<small>" +
            esc(l.home) +
            " · " +
            esc(date(l.time, homeOf(l.home)?.zone)) +
            "</small><small>" +
            esc(l.text) +
            "</small>" +
            (l.nextTime
              ? "<small><strong>Next time:</strong> " + esc(l.nextTime) + "</small>"
              : "") +
            "</b>" +
            (l.aiOutcome ? '<span class="state">' + esc(l.aiOutcome) + "</span>" : "") +
            "<i>›</i></button>",
        )
        .join("") ||
        panel(
          "Nothing learned yet",
          "Record what worked and add advice for next time when you close an issue.",
        ))
    );
  const owners = [...new Set(all.map((r) => r.owner).filter(Boolean))].sort();
  const selectedFilters = [
    ["fHome",fHome],["fOwner",fOwner === "-" ? "Unassigned" : fOwner],
    ["fCat",fCat],["dates",fFrom || fTo ? (fFrom || "Start")+" – "+(fTo || "End") : ""],
    tab === "active" ? ["fWork",fWork] : ["fOutcome",fOutcome && outcomes[fOutcome]]
  ].filter(([,v])=>v);
  html +=
    '<div class="filters searchbar"><input type="search" id="search" aria-label="Search issues" placeholder="Search the board" value="' +
    esc(q) +
    '"><button type="button" class="pill" data-a="filters" aria-controls="filters" aria-expanded="'+filtersOpen+'">Filters'+(selectedFilters.length ? " · "+selectedFilters.length : "")+'</button>' +
    (q || selectedFilters.length || quick !== "all" ? btn("clear","Clear") : "") +
    '</div><div class="filters" id="filters"'+(filtersOpen ? "" : " hidden")+'><select id="fHome" aria-label="Home">' +
    options([["", "All homes"], ...db.homes.map((h) => h.name)], fHome) +
    '</select><select id="fOwner" aria-label="Owner">' +
    options([["", "All owners"], ["-", "Unassigned"], ...owners], fOwner) +
    '</select><select id="fCat" aria-label="Category">' +
    options([["", "All categories"], ...new Set([...categoriesOf(db), ...all.map(r=>r.cause)])], fCat) +
    (tab === "active"
      ? '</select><select id="fWork" aria-label="Follow-up">' +
        options([["","All follow-ups"],["urgent","Urgent or critical"],["overdue","Overdue"],["pending","Awaiting acceptance"],["accepted","Accepted"],["old","Open 15+ days"],["held","Review holds"],["drafts","Pending updates"],
          ...[...new Set([...prefs().waits,...open.map(r=>r.waitingFor).filter(Boolean)])].map(w=>["wait:"+w,"Waiting · "+w])], fWork)
      : '</select><select id="fOutcome" aria-label="Closure outcome">'+options([["","All outcomes"],...Object.entries(outcomes)],fOutcome)) +
    "</select>" +
    btn("dates",fFrom || fTo ? esc((fFrom || "Start")+" – "+(fTo || "Today")) : "Dates","pill") +
    "</div>" +
    (selectedFilters.length && !filtersOpen ? '<div class="line applied">'+selectedFilters.map(([key,v]) =>
        '<button type="button" class="pill" data-a="removeFilter" data-key="'+key+'" aria-label="Remove filter '+esc(v)+'">'+esc(v)+' ×</button>').join("")+'</div>' : "");
  if (tab === "resolved") {
    const list = all
      .filter((r) => r.state === "resolved" && matches(r))
      .sort((a, b) => Date.parse(b.resolution.time) - Date.parse(a.resolution.time));
    return (
      html +
      (list
        .map(
          (r) =>
            '<button class="row" data-a="detail"' +
            data({ home: r.home, item: r.item }) +
            "><b>" +
            esc(r.item) +
            "<small>" +
            esc(r.home) +
            " · " +
            esc(r.cause) +
            " · " +
            esc(date(r.resolution.time, r.zone)) +
            "</small><small>" +
            esc(r.resolution.note) +
            (r.resolution.method ? " · "+esc(r.resolution.method) : "") +
            '</small></b><span class="state">'+outcomes[r.resolution.outcome || "resolved"]+'</span><i>›</i></button>',
        )
        .join("") || "<p>No resolved issues match.</p>")
    );
  }
  const shown = open.filter(
    (r) =>
      matches(r) &&
      (quick === "all" ||
        (quick === "new" && r.state === "new") ||
        (quick === "flagged" && r.flag) ||
        (quick === "unsorted" && r.cause === causes[0])),
  );
  if (quick === "all" && !q && !fWork && !fCat && !fOwner && !fFrom && !fTo) html += guestPanel();
  else {
    const checks=signalsFor().filter(x=>(!fHome || x.home===fHome) && needsReplyCheck(x)).length;
    if(checks) html += '<div class="flex practice">'+checks+' guest '+(checks===1?'message needs':'messages need')+
      ' a reply check.'+btn("guests","Review all homes")+'</div>';
  }
  if (shown.length !== open.length)
    html += '<div class="no-match" role="status">'+shown.length+' of '+open.length+' open issues '+(!shown.length ? btn("clear","Show all") : "")+'</div>';
  if (!shown.length && q) html += btn("archive","Search all closed issues");
  if (choosing) {
    const visible = new Set(shown.map(r=>cardKey(r.home,r.item)));
    for (const key of picked) if (!visible.has(key)) picked.delete(key);
    html += '<div class="selection flex"><strong id="countPicked">'+picked.size+' selected</strong>'+
      btn("cancelGroup","Cancel")+btn("reviewGroup","Review selection","cta")+"</div>";
  }
  const renderGroup = rows => {
    const routine = rows.filter(r=>r.hold && !r.urgent && !r.guest);
    const grouped = new Set(routine);
    return rows.filter(r=>!grouped.has(r)).map(kcard).join("") +
      (routine.length ? '<details class="routine" '+(q || fWork || fCat || fOwner || fFrom || fTo || quick!=="all" || routine.some(r=>expanded.has(cardKey(r.home,r.item))) ? "open" : "")+'><summary>Routine reviews ('+routine.length+')</summary>'+routine.map(kcard).join("")+'</details>' : "");
  };
  if (listMode) return html + '<div class="issues-list">'+renderGroup(shown)+'</div>';
  html +=
    '<nav class="jumps" aria-label="Jump to stage">'+states.map(st =>
      '<button type="button" data-a="jump" data-id="stage-'+st+'" aria-label="Jump to '+esc(stage(st))+'">'+esc(stage(st))+' <b>'+shown.filter(r=>r.state===st).length+'</b></button>').join("")+'</nav>' +
    '<div class="columns">' +
    [
      ["new", "var(--ink)"],
      ["working", "#2f6fb6"],
      ["waiting", "#b07d16"],
    ]
      .map(([st, color]) => {
        const col = shown.filter((r) => r.state === st);
        return (
          '<section class="col" tabindex="-1" id="stage-'+st+'" data-state="' +
          st +
          '" style="--accent:' +
          color +
          '" aria-label="' +
          esc(stage(st)) +
          '"><div class="colhead"><h2>' +
          esc(stage(st)) +
          '</h2><button type="button" class="back-up" data-a="jump" data-id="overview" aria-label="Back to filters">↑</button><span class="count">' +
          col.length +
          "</span></div>" +
          (renderGroup(col) || '<p class="empty">Nothing here</p>') +
          "</section>"
        );
      })
      .join("") +
    "</div>";
  return html;
}

function firstVisit() {
  return '<section class="welcome intro"><div><h1>Start with one home</h1>'+
    (appInfo?.hosted?'<p>Add a home or explore the sample first. You can invite teammates in Settings.</p>':'<p>Give it a name and you’re ready to track repairs. No sign-up or payment needed.</p>')+
    '<div class="flex">'+btn("setup","Add a home","cta")+btn("hospitable","Import from Hospitable")+'</div></div>'+
    pic(pics[0])+'</section><div class="start-options">'+
    '<div><h2>Want to look around?</h2><p>Practice with fictional repairs.</p>'+btn("switch","Explore sample")+'</div>'+
    '<div><h2>Already have a file?</h2><p>A backup restores work. A setup file sets the rules for new repairs.</p>'+
    '<div class="flex">'+btn("backup","Restore a backup")+btn("setupFile","Use a setup file")+'</div></div></div>'+
    '<p class="storage-note">'+(local ?
      "Your work stays in this browser profile. Use a regular window on a private computer. Download a backup before moving this file or clearing browser data." :
      appInfo?.hosted ? "This is a private hosted workspace. Your team can see every home and guest report you add." :
      "This app saves your work on the computer running the board. You can connect services later in Settings.")+
      ' New here? '+btn("guide","Read the host guide","link")+'</p>';
}
function guideView(db) {
  const p = profileOf(db);
  const L = labelsOf(db);
  const customCats = p.categories.filter(c => !Object.hasOwn(causeHints, c.name));
  const categoryExamples = {
    "Uncategorized": { ex: "A guest texted \"something smells weird\" and you haven't checked yet.", next: "Pick the real category once you know what caused it." },
    "Communication": { ex: "Guests couldn't find the Wi-Fi password because we never sent it before check-in.", next: "Add it to your welcome message or pre-arrival flow." },
    "Guidebook overlooked": { ex: "Guest asked how to turn on the hot tub even though the instructions were sent and posted.", next: "Make the step easier to spot or shorten the note." },
    "Preventable": { ex: "Dishwasher wasn't emptied, air filter was clogged, or a loose handle we already noticed.", next: "Add it to your cleaner checklist or maintenance schedule." },
    "Unpreventable": { ex: "Storm knocked out power, AC compressor failed suddenly, or noisy neighbor.", next: "Handle the guest quickly; track for warranty or owner notes." },
    "Guest caused": { ex: "Guest broke a wine rack, flushed something wrong, or forced the keypad.", next: "Take photos and consider a damage claim or deposit note." },
    "False alarm": { ex: "Guest thought the stove was broken, but it just needed the burner dial pushed in.", next: "Dismiss cleanly so it doesn't skew your real repair counts." },
  };
  const stageRows = [
    [L.new, "Just reported. Nobody has started working on it yet.", "Example: A guest reports a dripping bathroom sink."],
    [L.working, "Someone owns it and is actively handling it.", "Example: Your handyman is on the way to check the water heater."],
    [L.waiting, "Paused until someone else moves.", "Example: Waiting on a replacement keypad part, a vendor quote, or the guest's reply."],
    ["Looks resolved", "Your AI or team thinks it's fixed, waiting for you to double-check.", "Example: Cleaner sent a photo; you confirm before moving it to Resolved."],
    ["All closed", "Finished records kept on your timeline for future stays.", "Includes Resolved, Closed (unconfirmed), and Not an issue."],
  ];
  const priorityRows = [
    ["critical", "Critical", "Safety, habitability, or guest can't stay/get in.", "Gas smell, locked out at midnight, no heat or AC in extreme weather."],
    ["high", "Urgent", "Major stay impact. Handle right away.", "No hot water, Wi-Fi down for a remote worker, leaking pipe."],
    ["normal", "Normal", "Real problem, but the stay is fine for now.", "Loose cabinet handle, slow sink drain, noisy patio chair."],
    ["low", "Low", "Small touch-up or future improvement.", "Scuffed baseboard, spare lamp bulb, minor squeaky door."],
  ];
  const outcomeRows = [
    ["Resolved", "The fix is confirmed — only these count on the Resolved tile.", "You tested the door lock or saw photo proof of the repair."],
    ["Closed, unconfirmed", "Closed out without solid proof it was actually fixed.", "Guest checked out and stopped replying before anyone re-checked the Wi-Fi."],
    ["Not an issue", "Tracked for visibility, but nothing needed repair.", "Question about early check-in or a false alarm."],
  ];
  return '<div class="guide">' +
    '<section class="guide-hero"><h1>Host Guide &amp; Definitions</h1>' +
    '<p>Everything you need to run this board for your rental properties — in plain English, with real home examples. You can customize column names, categories, and timers anytime in <b>Settings → Workflow</b>.</p>' +
    '<div class="flex">' +
    (db.homes.length ? btn("board","Go to my board","cta") + btn("capture","Capture an issue") : btn("setup","Add my first home","cta") + btn("switch","Explore sample")) +
    '</div>' +
    '<div class="guide-jumps" role="navigation" aria-label="Guide sections">' +
    '<a href="#g-start">5-minute start</a><a href="#g-stages">Columns</a><a href="#g-types">Issue types</a><a href="#g-priority">Priorities</a><a href="#g-waiting">Waiting &amp; closing</a><a href="#g-links">Repeats &amp; links</a><a href="#g-hospitable">Hospitable &amp; AI</a>' +
    '</div></section>' +

    '<section class="guide-section" id="g-start"><h2>5-minute start (how you actually use it)</h2>' +
    '<p>Think of the board as your property’s repair memory: every issue stays tied to the home and stay where it happened.</p>' +
    '<ol class="guide-steps">' +
    '<li><div><b>Add your property</b><small>Click <b>Add a home</b> (or run a read-only import from Hospitable). Each home keeps its own time zone, check-back timer, and repair history.</small></div></li>' +
    '<li><div><b>Capture a real issue</b><small>Click <b>Capture issue</b> when a guest, cleaner, or co-host flags something. Give it a short, reusable title like <i>Hot water</i> or <i>Entry keypad</i> so future repeats attach to the same history.</small></div></li>' +
    '<li><div><b>Pick a type, priority, and owner</b><small>Choose the category that explains <i>why</i> it happened, set how urgent it is, and assign a person or team (like Maintenance, Housekeeping, or you).</small></div></li>' +
    '<li><div><b>Work it across the board</b><small>Move cards from <b>'+esc(L.new)+'</b> → <b>'+esc(L.working)+'</b> → <b>'+esc(L.waiting)+'</b>. Set a <b>Follow up</b> time so anything overdue jumps to the top of <b>Today</b>.</small></div></li>' +
    '<li><div><b>Verify before closing</b><small>Only pick <b>Resolved</b> once you actually know it’s fixed. Leave a quick note on how to prevent it next stay — that note shows up automatically if it ever happens again.</small></div></li>' +
    '<li><div><b>Save a backup</b><small>On the portable HTML file, keep it in one permanent folder and occasionally click <b>Backup &amp; restore → Download backup</b> to keep a safe copy on your computer or cloud drive.</small></div></li>' +
    '</ol></section>' +

    '<section class="guide-section" id="g-stages"><h2>How the board columns work</h2>' +
    '<p>Labels below match your board right now. Every open issue lives in one of three active stages.</p>' +
    '<div class="guide-grid">' + stageRows.map(([name, desc, ex]) =>
      '<article class="guide-card"><h3>'+esc(name)+'</h3><p>'+esc(desc)+'</p><p class="guide-ex">'+esc(ex)+'</p></article>'
    ).join("") + '</div></section>' +

    '<section class="guide-section" id="g-types"><h2>What type of issue is it? (Categories)</h2>' +
    '<p>Categories answer <b>why</b> the problem happened so you can stop repeat fires across turnovers — not just track tickets.</p>' +
    '<div class="guide-rule"><b>Quick rule of thumb:</b> Ask, <i>“Had we already told the guest?”</i><br><b>No</b> → <b>Communication</b> (fix your message or guidebook). &nbsp;·&nbsp; <b>Yes</b> → <b>Guidebook overlooked</b> (make it clearer or easier to find).</div>' +
    '<div class="guide-grid">' + causes.map(name => {
      const info = categoryExamples[name];
      return '<article class="guide-card"><h3>'+esc(name)+'</h3><p>'+esc(causeHints[name])+'</p>' +
        '<p class="guide-ex"><b>Example:</b> '+esc(info.ex)+'<br><b>Next step:</b> '+esc(info.next)+'</p></article>';
    }).join("") + '</div>' +
    (customCats.length ? '<div class="guide-rule" style="margin-top:14px;background:#f4f7f4;border-color:#d4dfd5;color:#243528"><b>Your active workflow categories:</b> ' +
      customCats.map(c => esc(c.name) + (c.owner ? ' → '+esc(c.owner) : '') + (c.minutes ? ' ('+c.minutes+' min check)' : '')).join(' · ') +
      '. Edit anytime in <b>Settings → Workflow</b>.</div>' :
      '<p style="margin-top:12px;margin-bottom:0;font-size:13px;color:#5c585f">Tip: Starter presets (Solo, Co-host, Team) also use <b>Maintenance</b>, <b>Turnover</b>, and <b>Guest question</b> with built-in check-back timers. You can rename or add categories anytime in <b>Settings → Workflow</b>.</p>') +
    '</section>' +

    '<section class="guide-section" id="g-priority"><h2>Priority levels</h2>' +
    '<p>Priorities sort your <b>Today</b> queue so guest-impacting issues always rise above small touch-ups.</p>' +
    '<div class="guide-grid">' + priorityRows.map(([cls, name, desc, ex]) =>
      '<article class="guide-card"><h3><span class="guide-tag '+cls+'">'+esc(name)+'</span></h3><p>'+esc(desc)+'</p><p class="guide-ex"><b>Example:</b> '+esc(ex)+'</p></article>'
    ).join("") + '</div></section>' +

    '<section class="guide-section" id="g-waiting"><h2>Waiting reasons &amp; closing outcomes</h2>' +
    '<div class="guide-two">' +
    '<article class="guide-card"><h3>Waiting reasons (currently on your board)</h3><p>When a card moves to <b>'+esc(L.waiting)+'</b>, pick what’s holding it up so your next morning check knows who to nudge:</p>' +
    '<p>'+((p.waits.length ? p.waits : ["Vendor","Guest","Parts"]).map(w => '<span class="guide-tag">'+esc(w)+'</span>').join(" "))+'</p>' +
    '<p class="guide-ex">Add or edit waiting reasons in <b>Settings → Workflow</b>.</p></article>' +
    '<article class="guide-card"><h3>Why closing has 3 options</h3><p>Picking the honest outcome keeps your property health accurate:</p>' +
    '<ul class="guide-list">'+outcomeRows.map(([n,d,e]) => '<li><b>'+esc(n)+':</b> '+esc(d)+' <i>('+esc(e)+')</i></li>').join("")+'</ul></article>' +
    '</div></section>' +

    '<section class="guide-section" id="g-links"><h2>Recurring issues &amp; linked cards</h2>' +
    '<p>Real rental problems repeat. The board is built to keep that memory instead of starting fresh every stay.</p>' +
    '<ul class="guide-list">' +
    '<li><b>Same title = automatic reopen:</b> Reporting <i>Hot water</i> at the same home reopens the earlier card so you immediately see past notes, dates, and fixes.</li>' +
    '<li><b>Select issues → Link issues:</b> Connect related cards without losing either record — mark them as a <b>duplicate</b> (same incident), a <b>repeat</b> (happened again later or at another home), or <b>related</b> (may share a cause).</li>' +
    '<li><b>Hold for review:</b> Pauses AI changes on an issue and holds its drafts until a person checks it.</li>' +
    '</ul></section>' +

    '<section class="guide-section" id="g-hospitable"><h2>How Hospitable &amp; AI fit in</h2>' +
    '<div class="guide-two">' +
    '<article class="guide-card"><h3>Built for Hospitable hosts (read-only)</h3>' +
    '<p><b>Portable HTML file:</b> Run a one-time home import using your Hospitable API token. The token is never saved in storage or backups.</p>' +
    '<p><b>Mac app &amp; self-hosted server:</b> Checks reservations, guest messages, and reviews every 15 minutes. Possible problems land under <b>From guests</b> — nothing goes on your board until you click <b>Add to board</b> or <b>Not an issue</b>.</p></article>' +
    '<article class="guide-card"><h3>Optional AI &amp; AI learning</h3>' +
    '<p>You don’t need AI to use the board. On the Mac app or self-hosted server, you can connect Claude, Codex, Grok Build, OpenAI, Gemini, or local Ollama.</p>' +
    '<p>Your category corrections, dismissed guest alerts, reopened fixes, and advice collect under <b>AI learning</b> so your AI gets sharper over time. It can flag <b>Looks resolved</b> and draft updates — it <b>never</b> closes an issue or sends a guest message without you.</p></article>' +
    '</div>' +
    '<div class="guide-rule" style="margin-top:14px;margin-bottom:0"><b>Safety reminders:</b> Never paste door codes, Wi-Fi passwords, or API tokens into issue notes. Use <b>View sample</b> anytime to practice safely with fictional homes.</div>' +
    '</section></div>';
}
function firstRepair(db) {
  return !sampleMode && !restored && db.homes.length>0 && !db.events.length && account()?.role!=="viewer";
}
function todayView(db) {
  const queue = attention(db);
  let html = '<div class="lead"><div><h1>Today</h1></div></div>';
  if(queue.some(r=>!r.hold)) html+=helpButton("brief");
  if (firstRepair(db))
    html += '<section class="welcome"><div><h2 style="overflow-wrap:anywhere">'+
      (db.homes.length===1 ? esc(db.homes[0].name)+" is ready" : "Your homes are ready")+'</h2>'+
      '<p>Choose a repair, such as a dripping tap. Add a short note about what needs to happen next.</p>'+
      btn("capture","Add your first issue","cta")+
      (!local && !restored && !sampleMode && prefs().ai && managesBoard()?btn("ai","Connect your AI","pill"):"")+'</div>'+pic(pics[0])+'</section>';
  if (!sampleMode && !restored && !local) html+=deliveryAlerts(db);
  const waiting = signalsFor().length;
  const failed = !local && !sampleMode && !restored && guestData.connected && guestData.last?.status === "error";
  if (failed)
    html +=
      '<div class="panel warn"><h3>Hospitable sync failed</h3><p>' +
      esc(guestData.last.error || "") +
      "</p>" +
      btn("health", "See what to do") +
      "</div>";
  if (waiting)
    html +=
      '<div class="panel guest"><h3>From guests · ' +
      waiting +
      "</h3><p>Possible problems in guest messages and reviews are waiting for you.</p>" +
      btn("guests", "Review them", "cta") +
      "</div>";
  if (!firstRepair(db)) html +=
    '<div class="line">' +
    btn("board", "Open the board") +
    (!local && !restored && !sampleMode && prefs().ai ? btn("ai", appInfo?.model?.models?.length?"AI settings":"Connect your AI") : "") +
    "</div>" +
    '<div class="summary"><h2>Needs attention</h2><b>All homes · ' +
    queue.length +
    " open</b></div>" +
    (queue
      .map(
        (r) =>
          '<button class="row task" data-a="detail"' +
          data({ home: r.home, item: r.item }) +
          '><span class="dot ' +
          (r.urgent || (r.due && r.due <= now()) ? "red" : "") +
          '"></span><b>' +
          esc(r.item) +
          "<small>" +
          esc(r.home) +
          " · " +
          esc(r.owner || "Unassigned") +
          (r.ai ? " · From " + (r.reporter && r.reporter !== "Host" ? r.reporter : "your AI") : r.guest ? " · From a guest" : "") +
          "</small><small>" +
          esc(due(r)) +
          '</small></b><span class="state">' +
          esc(stateText(r)) +
          "</span><i>›</i></button>",
      )
      .join("") || panel("All clear", "No open issues across your homes."));
  html +=
    '<h2>Across your homes</h2><div class="cards">' +
    db.homes
      .map((h, i) => {
        const count = board(db, h.name).filter((r) => r.state !== "resolved").length;
        const st = stayNow(h.name);
        const stayLine = !st
          ? ""
          : Date.parse(st.arrival) <= Date.now()
            ? "Guest staying until " + shortDay(st.departure)
            : "Next check-in " + shortDay(st.arrival);
        return (
          '<button class="card" data-a="house"' +
          data({ home: h.name }) +
          ">" +
          pic(photoFor(h, i)) +
          "<strong>" +
          esc(h.name) +
          "</strong><small>" +
          count +
          (count === 1 ? " open issue" : " open issues") +
          (stayLine ? " · " + esc(stayLine) : "") +
          "</small></button>"
        );
      })
      .join("") +
    "</div>";
  return html;
}

function detailView() {
  const r = selected();
  if (!r) {
    view = "board";
    return boardView(active());
  }
  property = r.home;
  const open = r.state !== "resolved";
  let html =
    btn("board", "‹ Board", "back") +
    '<div class="lead"><div><div class="kicker">' +
    esc(r.home) +
    "</div><h1>" +
    esc(r.item) +
    "</h1></div></div>" +
    panel(
      open ? stateText(r) + (r.waitingFor ? " · " + r.waitingFor : "") : outcomes[r.resolution?.outcome || "resolved"],
      (open ? due(r) + " · " : "") +
        r.cause +
        " · " +
        (r.owner || "Unassigned") +
        (r.ai ? " · Reported by " + (r.reporter && r.reporter !== "Host" ? r.reporter : "your AI") : r.guest ? " · From a guest" : ""),
    );
  const attempts=sampleMode || restored ? [] : dispatches.filter(x=>x.home===r.home && x.issue===r.item);
  if (attempts.length) html+='<section class="panel ledger"><h3>Delivery status</h3>'+receipts(attempts,true)+'</section>';
  const links = connections(r);
  if (links.length) html += '<section class="panel"><h3>Connected issues</h3><div class="flex">'+links.map(e=>
    btn("detail",esc(relations[e.relation]+" · "+e.peerHome+" · "+e.peerItem),"pill",{home:e.peerHome,item:e.peerItem})
  ).join("")+"</div></section>";
  const options_ = staysAt(r.home);
  const words = guestData.quotes?.[guestRef(r.home,r.report?.signal)];
  if (words) html += '<div class="panel guest"><h3>The guest wrote</h3><p class="quote">“' + esc(words) + "”</p></div>";
  if (r.stay)
    html +=
      '<div class="panel stay"><h3>Stay</h3><p>' +
      esc(stayText(r.stay,r.home)) +
      (r.stay.code ? " · " + esc(r.stay.code) : "") +
      "</p>" +
      extLink(r.stay.thread, "Open booking in Hospitable") +
      "</div>";
  else if (open && options_.length)
    html +=
      '<div class="line controls"><label>Guest stay<select id="dStay">' +
      options([["", "Not linked to a stay"], ...options_.map((x) => [x.id, stayText(x)])], "") +
      "</select></label></div>";
  if (open) {
    html += '<section class="panel dispatch"><h3>Review and updates</h3>' +
      (r.hold ? '<p><strong>AI changes paused</strong> · '+esc(r.hold.note)+'</p>' : "") +
      '<div class="line">' + btn("hold",r.hold ? "Release hold" : "Hold for review") +
      btn("progress","Draft update") + (r.hold?"":helpButton("summary")+helpButton("next")) + "</div>" +
      r.drafts.map(d => '<div class="draft"><b>For '+esc(d.audience)+'</b><p>'+esc(d.note)+'</p><div class="flex">'+
        (appInfo?.delivery && !sampleMode && !restored && !r.hold && !attempts.some(x=>x.id===d.id) ? btn("reviewSend","Review & send","cta",{id:d.id}) : "") +
        btn("copyDraft","Copy text","pill",{id:d.id}) + btn("receipt","Record delivery","pill",{id:d.id}) +
        btn("withdraw","Withdraw","pill",{id:d.id}) + "</div></div>").join("") + "</section>";
  }
  if (r.flag)
    html +=
      '<div class="panel flagged"><h3>Looks resolved</h3><p>' +
      esc(r.flag.note) +
      " · " +
      esc(date(r.flag.time, r.zone)) +
      '</p><div class="flex">' +
      btn("confirm", "Yes, it's resolved", "cta") +
      btn("reject", "Still open") +
      "</div></div>";
  if (open)
    html +=
      '<div class="line">' +
      btn("triage","Triage","pill",{home:r.home,item:r.item}) +
      btn("follow", "Assign or reschedule", "cta") +
      btn("update", "Update issue") +
      btn("resolve", "Close with evidence") +
      "</div>" +
      '<div class="line controls"><label>Column<select id="dState">' +
      options(
        ["new", "working", "waiting"].map((s) => [s, stage(s)]),
        r.state,
      ) +
      '</select></label><label>Category<select id="dCat" data-hint>' +
      options(categoryOptions(r.cause), r.cause) +
      '</select><small class="hint"></small></label></div>';
  html +=
    btn("again", r.resolution?.flagConfirmed ? "Reopen AI-confirmed issue" : "+ Related report") +
    "<h2>Timeline</h2>" +
    [...r.events]
      .reverse()
      .map(
        (e) =>
          '<div class="row"><b>' +
          esc(e.kind === "closed" ? outcomes[e.outcome || "resolved"] : kindLabel[e.kind] || e.kind) +
          " · " +
          esc(date(e.time, r.zone)) +
          "<small>" +
          esc(e.note) +
          "</small>" +
          (e.nextTime ? "<small>Next time · " + esc(e.nextTime) + "</small>" : "") +
          (e.extra ? "<small>" + esc(extraText(e)) + "</small>" : "") +
          "<small>" +
          esc(who(e)) +
          (e.priorityMatch ? " · Automatic priority" : "") +
          (e.cause ? " · " + esc(e.cause) : "") +
          (e.severity ? " · "+priorities[e.severity] : "") +
          (e.method ? " · "+esc(e.method) : "") +
          (e.outcome ? " · "+outcomes[e.outcome] : "") +
          (e.audience ? " · "+esc(e.audience) : "") +
          (e.aiOutcome ? " · " + esc(e.aiOutcome) : "") +
          (e.owner ? " · " + esc(e.owner) : "") +
          (e.due ? " · " + esc(date(e.due, r.zone)) : "") +
          "</small></b></div>",
      )
      .join("");
  return html;
}

function connected() {
  return !local && guestData.connected;
}
const channelTypes = {hospitable:"Hospitable",quo:"Quo SMS",email:"Resend email",whatsapp:"WhatsApp",twilio:"Twilio SMS",webhook:"Webhook"};
if(appInfo?.hosted) delete channelTypes.webhook;
let inboxSettings=null, dispatches=[];
async function loadDelivery(){
  if (local) return false;
  const scope=view==="detail" && focus && !sampleMode && !restored ?
    "?"+new URLSearchParams({home:focus.home,issue:focus.item}) : "";
  const before=JSON.stringify([inboxSettings,dispatches,appInfo.delivery]);
  if (!account() || account().role==="admin") {
    inboxSettings=await get("/messaging"+scope);
    dispatches=inboxSettings.attempts;
    appInfo.delivery=!!inboxSettings.routes.length;
  } else {
    dispatches=await get("/deliveries"+scope);
    const latest=await get("/info");
    appInfo.delivery=latest.delivery;
    appInfo.model=latest.model;
  }
  return before!==JSON.stringify([inboxSettings,dispatches,appInfo.delivery]);
}
const needsReview = e => !e.followUp && ["failed","rejected","unknown"].includes(e.status);
const receiptTime = value => new Date(value).toLocaleString(undefined,{month:"short",day:"numeric",year:"numeric",hour:"numeric",minute:"2-digit"});
const statusLabel = entry => '<strong class="dispatch-label '+esc(entry.status)+'">'+esc(entry.status)+'</strong>';
function deliveryAlerts(db){
  const rows=dispatches.filter(needsReview);
  if (!rows.length) return "";
  const known=new Set(db.events.map(e=>cardKey(e.property,e.item)));
  return '<section class="delivery-alerts"><div class="summary"><h2>Check delivery</h2><b>'+rows.length+
    (rows.length===1?" message":" messages")+'</b></div>'+rows.map(e=>{
    const title='<span><b>'+esc(e.issue)+'</b><small>'+esc(e.home+" · "+e.channel)+'</small></span>'+statusLabel(e);
    return known.has(cardKey(e.home,e.issue)) ?
      btn("detail",title+'<span aria-hidden="true">›</span>',"alert-link",{home:e.home,item:e.issue,receipt:e.id}) :
      '<div class="alert-link">'+title+'<small>Issue unavailable</small></div>';
  }).join("")+"</section>";
}
function receipts(rows,detail=false){
  const guidance={
    failed:"Check the destination and provider details before drafting a replacement.",
    rejected:"Correct the recipient or channel settings, then withdraw the rejected draft.",
    unknown:"Check the provider log before contacting anyone again. This message may have arrived.",
    accepted:"The provider accepted the request. Delivery is unconfirmed.",
  };
  return rows.map(e=>{
    const ids={home:e.home,id:e.id}, canAct=account()?.role!=="viewer";
    const actions=(e.trackable && canAct ? btn("checkReceipt","Check status","pill",ids) : "")+
      (needsReview(e) && canAct ? btn("followUp","Record follow-up","pill",ids) : "");
    const title=detail ? e.channel : e.home+" · "+e.issue;
    const meta=[!detail && e.channel,e.audience,receiptTime(e.created),e.by].filter(Boolean).join(" · ");
    return '<article class="receipt" tabindex="-1"'+data({receipt:e.id})+'><div class="receipt-top"><b>'+esc(title)+'</b>'+statusLabel(e)+'</div>'+
      '<small>'+esc(meta)+'</small>'+
      (e.reason ? '<div class="receipt-reason">'+esc(e.reason)+'</div>' : "")+
      (e.followUp ? '<p><b>Follow-up · '+esc(e.followUp.by)+'</b> · '+esc(receiptTime(e.followUp.time))+'<br>'+esc(e.followUp.note)+'</p>' :
        guidance[e.status] ? '<p>'+guidance[e.status]+'</p>' : "")+
      (e.checked ? '<small>Last checked '+esc(receiptTime(e.checked))+'</small>' : "")+
      (e.reference ? '<details><summary>Provider reference</summary><code>'+esc(e.reference)+'</code></details>' : "")+
      (actions ? '<div class="flex">'+actions+'</div>' : "")+'</article>';
  }).join("");
}
function deliveryPanel(){
  if(local) return panel("Copy drafts","Use the app edition to set up sending and track receipts.");
  if(!inboxSettings) return panel("Messaging unavailable","Reload the app to check delivery settings.");
  const {channels,routes}=inboxSettings;
  const reports=c=>c.type!=="whatsapp" ? "" : !c.reportsEnabled ? " · Delivery reports off" :
    c.lastReport ? " · Last signed report "+receiptTime(c.lastReport) : " · Waiting for a signed report";
  const row=(title,sub,action,i)=>'<div class="dispatch-row"><div><b>'+esc(title)+'</b><small>'+esc(sub)+'</small></div>'+
    btn(action,"Remove","quiet",{index:i})+"</div>";
  return '<section class="panel"><div class="flex"><h3>Sending channels</h3>'+btn("channelNew","Add channel","cta")+
    '</div><p>Every send requires review. Adding a channel saves its settings without testing delivery.</p>'+
    (channels.map((c,i)=>row(c.name,c.label+" · "+c.sender+(c.template?" · "+c.template:"")+reports(c),"removeChannel",i)).join("") ||
    "<p>Copy drafts manually or connect "+Object.values(channelTypes).join(", ")+".</p>")+
    '</section><section class="panel"><div class="flex"><h3>Recipients</h3>'+
    (channels.length && live.homes.length ? btn("routeNew","Add route") : "")+
    '</div><p>Choose which channel reaches each audience at a home. Use a separate guest route per booking, or link Hospitable to use the synced stay.</p>'+
    (!live.homes.length ? "<p>Add a home to your workspace first.</p>" : "")+
    routes.map((r,i)=>row(r.home+" · "+r.audience+(r.booking?" · "+r.booking:""),r.channel+" → "+(r.recipient||"Linked reservation"),"removeRecipient",i)).join("")+
    '</section><section class="panel"><h3>Delivery history</h3><p>Showing the latest 100 attempts and all messages waiting for follow-up. Open an issue for its full history.</p>'+
    (receipts(dispatches)||"<p>No sends recorded.</p>")+"</section>";
}
function editMessaging(action,index){
  const {channels,routes,version}=inboxSettings;
  async function saveChange(value){
    const next=await call("/messaging","POST",{action,index,version,value});
    inboxSettings=next;
    dispatches=next.attempts;
    appInfo.delivery=!!next.routes.length;
    info("Messaging settings saved");
  }
  if(action==="removeRoute" || action==="removeChannel"){
    const title=action==="removeRoute"?routes[index].home+" · "+routes[index].audience+" · "+routes[index].channel:channels[index].name;
    return modal("Remove "+title+"?","<p>Prior delivery records stay on this board.</p>","Remove",()=>saveChange({}));
  }
  if(action==="addChannel"){
    modal("Add channel",select("type","Provider",Object.entries(channelTypes),"hospitable")+
      input("name","Channel name")+'<div id="providerFields"></div>'+
      '<label>Credential<input type="password" name="token" required autocomplete="new-password"></label>'+
      '<p>Saved on the server. Keep credentials out of drafts and backups.</p>',"Save channel",saveChange);
    const field=$('#content [name="type"]');
    field.onchange=()=>{
      $('#content [name="token"]').value="";
      $("#providerFields").innerHTML={
        email:input("from","Verified sender email","","email")+input("subject","Email subject","Issue update")+"<p>Use a Resend API key.</p>",
        quo:input("from","Quo sending number including + and country code")+"<p>Use your Quo API key.</p>",
        twilio:input("sid","Account SID")+input("from","Twilio sending number including + and country code")+"<p>Use the account auth token.</p>",
        hospitable:"<p>Use a Hospitable access token with permission to send reservation messages. Connect and sync your homes separately.</p>",
        whatsapp:input("from","WhatsApp phone number ID")+input("template","Approved template name (optional)","","text",false)+
          input("language","Template language","en_US","text",false)+input("firstParameter","Fixed first value for two-variable templates (optional)","","text",false)+
          "<p>Use a Meta access token. Free text needs an open service window. For templates, the draft fills the last body variable.</p>"+
          '<details><summary>Delivery callbacks</summary><p>Use your HTTPS origin with /callbacks/whatsapp.</p>'+
          input("appSecret","Meta app secret","","password",false)+input("verifyToken","Callback verification token","","password",false)+"</details>",
        webhook:input("url","HTTPS endpoint","","url")+"<p>Use the receiver’s bearer token.</p>",
      }[field.value];
    };
    field.onchange();
  }else{
    modal("Add route",select("home","Home",live.homes.map(h=>h.name),property)+
      select("channel","Channel",channels.map(c=>c.name),channels[0].name)+'<div id="recipientFields"></div>',"Save route",saveChange);
    const route=$('#content [name="channel"]');
    route.onchange=()=>{
      const type=channels.find(c=>c.name===route.value).type;
      const native=type==="hospitable";
      $("#recipientFields").innerHTML=select("audience","Audience",native?["guest"]:["guest","owner","vendor"],"guest")+
        (native?"<p>Routes only to the accepted reservation linked to the issue.</p>":
        '<div id="bookingField"></div>'+input("recipient",type==="email"?"Email address":type==="webhook"?"Recipient identifier":"Phone number including + and country code"));
      const audience=$('#content [name="audience"]');
      if(!native){
        audience.onchange=()=>$("#bookingField").innerHTML=audience.value==="guest"?input("booking","Booking code"):"";
        audience.onchange();
      }
    };
    route.onchange();
  }
}
async function reviewMessage(home,id,channel){
  const review=await call("/delivery-preview","POST",{home,id,channel});
  if(review.choices){
    return modal("Choose a channel",select("channel","Send through",review.choices,review.choices[0]),"Review message",async f=>{
      await reviewMessage(home,id,f.channel);
      return false;
    });
  }
  const d=review.details;
  modal("Review before sending",
    "<p>"+esc(review.home)+" · "+esc(review.issue)+"</p><p>"+esc(d.name+" · "+d.label+" · "+d.sender)+"</p><p>To "+esc(review.audience)+" · <strong>"+
    esc(review.recipient)+"</strong>"+(review.booking?" · Booking "+esc(review.booking):"")+"</p>"+
    (d.subject?"<p>Subject · "+esc(d.subject)+"</p>":"")+
    (d.template?"<p>Template · "+esc(d.template+" · "+d.language+(d.firstParameter?" · "+d.firstParameter:""))+". The text below fills the last variable.</p>":"")+
    '<p class="panel review-text">'+esc(review.message)+"</p>",
    "Send message",async()=>{
      try{
        const result=await call("/deliver","POST",review);
        await refresh();
        info(review.channel+" · "+result.status+" · "+result.reference);
      }catch(err){
        $("#submit").hidden=true;
        throw err;
      }finally {
        await loadDelivery().catch(()=>{});
        render();
      }
    });
}

// Update checks are opt-in for this browser. Never send a board session or
// any workspace data to a release server. Downloads stay under host control.
const feed=local && typeof portableOrigin==="string" && portableOrigin;
const releaseKey = "board-updates:"+(feed || releaseRepo);
const week = 7*24*60*60*1000;
let weekly=false, lastAttempt=0, latest=null, checking=false, updateMessage="";
try {
  weekly=localStorage.getItem(releaseKey)==="weekly";
  lastAttempt=Number(localStorage.getItem(releaseKey+":time")) || 0;
  if(weekly && managesBoard()){
    const cached=JSON.parse(localStorage.getItem(releaseKey+":release"));
    if(cached)latest=releaseDetails(cached,releaseRepo,boardVersion,local);
  }
} catch {}
function managesBoard(){return !account() || account().role==="admin";}
const canUpdate=()=>managesBoard() && !restored && !sampleMode;
function saveUpdateReminder(){
  if(localStorage.getItem(releaseKey)!=="weekly")return;
  // Keep only the public version and the validated download for this edition.
  localStorage.setItem(releaseKey+":time",String(lastAttempt));
  if(!latest?.newer){localStorage.removeItem(releaseKey+":release");return;}
  localStorage.setItem(releaseKey+":release",JSON.stringify(latest.record));
}
function updateBadge(){
  const control=$("#updates");
  control.hidden=!canUpdate();
  control.textContent=latest?.newer ? "Update available · "+latest.version : "Updates · "+boardVersion;
  control.classList.toggle("available",!!latest?.newer);
  const tab=$('[data-a=section][data-section=updates]');
  if(tab)tab.textContent=latest?.newer ? "Updates · New" : "Updates";
}
function updatePanel(){
  if(appInfo?.hosted) return panel("Hosted board · "+boardVersion,"Your host installs updates. Refresh this page after an update. You can download your homes and issues under Backup.");
  const link=(url,label)=>'<a target="_blank" rel="noopener noreferrer" href="'+esc(url)+'">'+esc(label)+'</a>';
  const source=releaseRepo && releaseLinks(releaseRepo);
  return '<div class="update-panel"><h3>'+(local?"Portable board":"Installed board")+' · '+esc(boardVersion)+'</h3>'+
    (feed ? '<p>Check for a new version online. Your homes and issues stay here.</p>'+
      btn("checkUpdates",checking ? "Checking…" : "Check for updates","pill")+
      '<p role="status">'+esc(updateMessage)+'</p>' :
      source ? '<p>Check GitHub for a new version. Your board data stays here. You decide when to install.</p>'+
      btn("checkUpdates",checking ? "Checking…" : "Check for updates","pill")+
      '<p role="status">'+esc(updateMessage || (latest?.newer ? "Version "+latest.version+" is available." : ""))+'</p>'+
      (latest?.newer ? '<p>'+link(latest.notes,"What’s new in "+latest.version)+'</p>' : '')+
      '<label class="weekly"><input id="weekly" type="checkbox" '+(weekly?'checked':'')+'> Check weekly while this board is open in this browser</label>'
      : '<p>Get new versions from the person who provided this board.</p>')+
    '<h3>How to update</h3>'+
    (live.homes.length ? '<p>Save a copy of your homes and issues first. Keep it somewhere private.</p>'+btn("updateBackup","Download backup") : '')+
    (local ? '<p>Open the new HTML file in the same browser. If your homes are missing, choose <strong>Restore a backup</strong>. Check your work before removing the old file.</p>' :
      '<p>On the Mac running this board, unzip the new release and double-click <strong>install.command</strong>. It saves a backup and keeps your homes and settings. Refresh any open tabs afterward.</p>')+
    (feed && latest?.newer ? link(feed+"/free","Download the new portable board") :
      source ? (latest?.download ? link(latest.download,local?"Download the new portable board":"Download the Mac update") :
      link(source.page,"Browse releases on GitHub")) : '')+"</div>";
}
function refreshUpdates(){
  updateBadge();
  const panel=$("#updates-panel");
  if (panel && canUpdate()) {
    panel.innerHTML=updatePanel();
    const check=panel.querySelector("[data-a=checkUpdates]");
    if(check)check.disabled=checking;
  }
}
async function checkForUpdates(){
  if((!releaseRepo && !feed) || !canUpdate() || checking)return;
  checking=true;updateMessage="Looking for a release…";refreshUpdates();
  lastAttempt=Date.now();
  try {if(weekly)localStorage.setItem(releaseKey+":time",String(lastAttempt));} catch {}
  try {
    const response=await fetch(feed ? feed+"/version" : releaseLinks(releaseRepo).api,{redirect:"error",credentials:"omit",referrerPolicy:"no-referrer",
      cache:"no-store",signal:AbortSignal.timeout(10000)});
    if(feed){
      if(!response.ok)throw Error();
      const {version}=await response.json();
      latest={version,newer:compareVersions(version,boardVersion)>0};
      updateMessage=latest.newer ? "Version "+version+" is available." : "No newer version. You have version "+boardVersion+".";
      return;
    }
    if(response.status===404) {latest=null;updateMessage="No public release was found. For a private board, ask the person who shared it for the latest download.";return;}
    if(!response.ok)throw Error();
    latest=releaseDetails(await response.json(),releaseRepo,boardVersion,local);
    updateMessage=latest.newer ? "Version "+latest.version+" is available."+
      (!latest.download?" The download for this edition isn’t listed yet.":"") :
      "No newer stable release. You have version "+boardVersion+".";
  } catch {
    if(feed)latest=null;
    updateMessage=feed ? "Couldn’t check for updates. Keep using this file and try again when you’re online." :
      "Couldn’t check GitHub. You can keep using this version and try again later.";
  } finally {
    checking=false;
    try {if(weekly)saveUpdateReminder();} catch {}
    refreshUpdates();
  }
}
function syncUpdatePreference(){
  try {
    weekly=localStorage.getItem(releaseKey)==="weekly";
    if(weekly)lastAttempt=Number(localStorage.getItem(releaseKey+":time")) || 0;
  } catch {weekly=false;}
  if($("#weekly"))$("#weekly").checked=weekly;
}
window.addEventListener("storage",e=>{
  if(e.key===releaseKey || e.key===null)syncUpdatePreference();
});
function scheduledCheck(){
  if(appInfo?.hosted || !releaseRepo || !canUpdate() || document.visibilityState!=="visible")return;
  syncUpdatePreference();
  if(weekly && Date.now()-lastAttempt>=week) void checkForUpdates();
}
document.addEventListener("change",e=>{
  if(e.target.id!=="weekly" || !canUpdate())return;
  try{
    localStorage.setItem(releaseKey,e.target.checked?"weekly":"off");
    weekly=e.target.checked;
    if(weekly){saveUpdateReminder();scheduledCheck();}
    else {lastAttempt=0;localStorage.removeItem(releaseKey+":time");localStorage.removeItem(releaseKey+":release");}
  }catch{e.target.checked=weekly;info("This browser couldn’t save the update preference.");}
});

const sections = [
  ...(account()?.role==="admin"?[["team","Team access"]]:[]),
  ["messaging","Messaging"],
  ["homes", "Homes"],
  ["workflow", "Workflow"],
  ["hospitable", "Hospitable"],
  ["ai", "Your AI"],
  ["health", "Health"],
  ["updates","Updates"],
  ["running", "Keep it running"],
  ["backup", "Backup"],
];
const head = (id, title) => '<h2 id="s-' + id + '" tabindex="-1">' + esc(title) + "</h2>";
const lines = (list) =>
  list.map(([a, b]) => '<div class="row"><b>' + esc(a) + "<small>" + esc(b) + "</small></b></div>").join("");
function status(ok, title, text) {
  return (
    '<div class="row status"><span class="dot ' +
    (ok === true ? "green" : ok === false ? "red" : "") +
    '"></span><b>' +
    esc(title) +
    "<small>" +
    esc(text) +
    "</small></b></div>"
  );
}

function teamPanel(){
  const list=appInfo.roster;
  return head("team","Team access")+
    '<p>Everyone you invite can see all homes, guest details and repair history on this board. Use a separate board for a different business.</p>'+
    '<div class="flex">'+btn("teamInvite","Invite a teammate","cta")+
    btn("teamRefresh","Refresh list")+'</div>'+
    '<p><small>This list shows people invited here. Your hosting administrator manages the original accounts.</small></p>'+
    (list ? list.map(p=>{
      const state=!p.expires?"Active":p.expires<=Date.now()?"Expired":"Pending · expires "+date(p.expires);
      return '<div class="line"><span style="overflow-wrap:anywhere">'+esc(p.name)+' · '+(p.role==="admin"?"Administrator":p.role==="operator"?"Operator":"Read only")+
        '<br><small>'+esc(state)+'</small></span>'+(p.role==="admin" && p.name===account().name?"<small>Your account</small>":btn("teamRemove",p.expires?"Cancel invite":"Remove access","pill",{id:p.id}))+'</div>';
    }).join("") || "<p>No teammates invited yet.</p>" : "<p>Refresh the list to see existing invitations.</p>");
}
async function updateTeam(change){
  const data=change ? await call("/team","POST",change) : await get("/team");
  appInfo.members=data.members;
  appInfo.roster=data.roster;
  return data;
}
function invitePerson(){
  modal("Invite a teammate",
    '<label>Name<input name="name" maxlength="80" autocomplete="off" required></label>'+
    select("role","Access",[["viewer","Read only"],["operator","Operator"]],"viewer")+
    "<p>Both roles can see guest details for every home. Operators can also update issues and send messages through connected channels.</p>"+
    "<p>You’ll get a private link to share. No email is sent.</p>","Create link",async f=>{
      const {code}=await updateTeam({action:"invite",name:f.name,role:f.role});
      render();
      if(!dialog.open) return false;
      modal("Share privately with "+f.name.trim(),
        '<p>This link works once and expires in 24 hours. Anyone with the link can join. Send it directly to your teammate.</p>'+
        '<label>Invitation link<input id="privateInvite" readonly value="'+esc(location.origin+"/#join-"+code)+'"></label>'+
        btn("teamCopy","Copy link","pill")+'<p id="copyInviteStatus" role="status"></p>'+
        "<p>Once you close this window, cancel the invitation to create a replacement.</p>","Done",()=>true);
      dialog.addEventListener("close",()=>{const field=$("#privateInvite");if(field)field.value="";},{once:true});
      return false;
    });
}
function removePerson(id){
  const person=appInfo.roster?.find(p=>p.id===id);
  if(!person)return;
  const cancel=!!person.expires;
  modal((cancel?"Cancel invitation for ":"Remove access for ")+person.name+"?",
    cancel?"<p>The link will stop working. If they already joined, refresh the list and review their access.</p>":
      "<p>This signs them out and disables their key. Their work history stays on the board. Reassign any open repairs they own.</p>",
    cancel?"Cancel invitation":"Remove access",async()=>{
      await updateTeam({action:"remove",id,pending:cancel});
      info(cancel?"Invitation cancelled":"Access removed");
    });
}

function settingsView(db) {
  if (sampleMode && !restored) return panel("Sample board","Switch to your own homes to change settings or connect a service.")+
    btn("switch","Use my homes","cta");
  if (restored) return panel("Settings","Leave the backup preview to change your connections or settings.")+
    btn("export","Download this preview");
  let html =
    '<div class="lead"><div><h1>Settings</h1></div></div><div class="subnav">' +
    sections.map(([k, t]) => btn("section", t, "pill", { section: k })).join("") +
    "</div>";
  if(appInfo?.billing){
    const b=appInfo.billing;
    html+=panel("Managed hosting",b.active?(b.ending?"Your subscription ends on "+new Date(b.until*1000).toLocaleDateString()+".":"$19 USD per month for this workspace. View invoices, change payment details or cancel in Stripe."):"Read-only. Check your subscription or download your backup.")+
      '<button id="billingPortal" class="cta">Manage billing</button>';
  }
  if(account()?.role==="admin")html+=teamPanel();
  html += head("homes", "Homes");
  if (current()) {
    const i = db.homes.indexOf(current());
    html +=
      '<div class="homepick">' +
      pic(photoFor(current(), i)) +
      '<div><select aria-label="Home" id="sHome">' +
      options(db.homes.map((h) => h.name), property) +
      "</select><small>" +
      esc(current().zone) +
      (current().hospitable ? " · Linked to Hospitable" : " · Not linked to Hospitable") +
      "</small>" +
      (!local && current().hospitable && connected() ? btn("photo", "Change photo") : "") +
      "</div></div>" +
      panel(
        "Recheck after " + rule() + " minutes",
        current().priorityItem ? "Urgent by default · " + current().priorityItem : "No automatic urgency",
      ) +
      '<div class="line">' +
      btn("rule", "Change timing") +
      btn("priorityRule", "Urgent issue rule") +
      (current().rules.length > 1 ? btn("undo", "Restore prior interval") : "") +
      "</div>";
    const drawn = db.homes.filter((h) => !h.photo).length;
    if (drawn)
      html += panel(
        drawn + (drawn === 1 ? " home shows a drawing" : " homes show a drawing"),
        "Use your listing photo so everyone spots the right home at a glance. Import from Hospitable links a home with the same name and brings its photo.",
      );
  }
  html +=
    '<div class="line">' +
    btn("home", "Add a home") +
    (current() ? btn("import", "Import CSV or JSON") + btn("template", "Example CSV") : "") +
    "</div>";

  html += head("workflow","Workflow") +
    panel(prefs().brand, prefs().stages.join(" → ") + " · " + prefs().categories.length + " categories" + (local ? "" : " · AI tools " + (prefs().ai ? "on" : "off"))) +
    '<div class="line">' + btn("workflow","Edit workflow","cta") + btn("setupFile","Use a setup file") + btn("exportProfile","Download profile") + "</div>";
  html += head("messaging","Messaging")+deliveryPanel();
  const linked = db.homes.filter((h) => h.hospitable).length;
  const last = guestData.last;
  html +=
    head("hospitable", "Hospitable") +
    panel(
      local ? "One-time import" : connected() ? "Connected" : "Not connected",
      linked +
        (linked === 1 ? " home linked" : " homes linked") +
        (!local && connected()
          ? " · " + (last?.finished ? "Last sync " + ago(last.finished) + " ago" + (last.status === "error" ? " (failed)" : "") : "First sync running")
          : ""),
    ) +
    '<div class="line">' +
    btn("hospitable", local ? "Import from Hospitable" : connected() ? "Sync homes" : "Connect Hospitable", "cta") +
    (!local && connected() ? btn("syncNow", "Check guest messages now") : "") +
    (connected() ? btn("disconnect", "Disconnect") : "") +
    "</div>" +
    (local ? panel("Import homes only", "This file reads home details and listing photos. Guest messages, reviews and stays need a server. If you connected an older file, open that copy and select Settings → Hospitable → Disconnect to remove its saved token.") :
      "<p>Sync reads the following data. Sending to guests requires a separate channel and a reviewed draft.</p>" +
      lines([
        ["Homes", "Name, address, time zone and listing photo."],
        ["Reservations", "30 days back to 60 days ahead: dates, the guest's first name and initial, and a link to the booking."],
        ["Guest messages", "Messages from guests staying around now, checked for problems like no hot water or a broken lock."],
        ["Reviews", "Reviews from the last 60 days with a low rating or a problem mentioned."],
      ]));

  html += head("ai", "Your AI") + (local
    ? panel("AI needs a server", "Track repairs by hand in this file. To connect a model, use a self-hosted or managed board.")
    : prefs().ai ? aiSection(db) : panel("AI tools are off","Enable them in Workflow to connect an assistant.")+((appInfo?.model?.models?.length || appInfo?.model?.plan?.active)?modelPanel():""));
  html += head("health", "Health") + healthSection();
  html += head("updates","Updates") + '<div id="updates-panel"></div>';
  html += head("running", "Keep it running") + runningSection();
  html +=
    head("backup", "Backup") +
    (appInfo?.hosted ? "<p>Keep downloads private. Issue history may contain booking details, notes, drafts and receipts. The guest inbox, provider logs and account keys stay out of this download.</p>" : !local && healthData
      ? "<p>The app saves a copy of your board every day and keeps the last 30, in " +
        esc(healthData.backups.folder) +
        ". Download one now and then to keep a copy off this computer.</p>"
      : "<p>Download a copy of your board to keep it safe or move it to another computer.</p>") +
    '<div class="line">' +
    btn("backup", "Backup & restore") +
    "</div>";
  return html;
}

function modelFamily(provider,id){
  if(provider==="anthropic"){
    const family=id.toLowerCase().split("-").find(part=>["sonnet","opus","haiku"].includes(part));
    return family?"Claude "+family[0].toUpperCase()+family.slice(1):"Claude";
  }
  return {openai:"OpenAI",gemini:"Gemini",xai:"Grok"}[provider];
}
const modelName=m=>(modelFamily(m.provider,m.model)||m.destination)+" · "+m.model;
const usageLink='<a href="https://chatgpt.com/settings/usage" target="_blank" rel="noopener noreferrer">Manage usage</a>';
const planNote=c=>c.provider==="chatgpt"?'<p>Using ChatGPT plan · '+usageLink+'</p>':"";
function planControls(c,enabled){
  const p=c.plan;
  if(!p?.active) return "";
  const name=p.accounts.find(a=>a.id===p.active)?.label;
  return '<p>ChatGPT connected · '+esc(name)+' · '+usageLink+'</p><div class="flex">'+
    (enabled?btn("planModel","Choose a ChatGPT model","pill"):"")+btn("planOut","Sign out of ChatGPT","pill")+'</div>';
}
function subscriptions(message=""){
  const c=appInfo.model,p=c.plan;
  const choices=p?.accounts.map(a=>[a.id,a.label])||[];
  modal("Use a subscription",
    (message?'<p role="alert">'+esc(message)+'</p>':"")+
    '<h3>ChatGPT in this board</h3>'+
    (!p?'<p>Personal ChatGPT plans are available on a single-user install. For a shared board, choose an API key or a local model.</p>':
     p.active?planControls(c,true):
     '<p>Allow plan usage at OpenAI. Choose a model before the first test uses your allowance or credits.</p>'+
     (choices.length?select("account","ChatGPT account",[...choices,["","Add another account"]],choices[0][0]):"")+
     '<button type="submit" class="cta" id="continueChatGPT">Continue with ChatGPT</button>')+
    '<h3>Claude and Grok</h3><p>Choose your model and ask about issues in Claude Desktop, Claude Code or Grok Build. To use Claude or Grok directly in this board, connect an API key.</p>'+
    btn("appGuide","Show app setup","pill"),
    "",p && !p.active?async f=>{
      const {url}=await call("/model/sign-in","POST",{version:c.version,account:f.account||undefined});
      location.assign(url);
      return false;
    }:null);
  $("#submit").hidden=true;
}
function choosePlanModel(){
  const c=appInfo.model,account=c.plan.active;
  modal("Choose a ChatGPT model",'<p>Using ChatGPT plan · '+usageLink+'</p>'+
    '<div id="planChoices" role="status">Looking up your available models…</div>'+
    '<p>The test asks for the word “Ready” and uses your plan. No board data goes into the test. '+
    (c.routes.default?"You can assign tasks after saving.":"Your first model becomes the default.")+'</p>',
    "Test and save",async f=>{
      const stop=new AbortController(),cancel=()=>stop.abort();
      dialog.addEventListener("close",cancel,{once:true});
      try{
        $("#submit").textContent="Testing…";
        appInfo.model=await call("/model","POST",{version:c.version,action:"add",provider:"chatgpt",account,model:f.model},stop.signal);
        info("ChatGPT model saved. Check Choose models by task to see where it runs.");
      }finally{
        dialog.removeEventListener("close",cancel);
        if($("#planChoices")) $("#submit").textContent="Test and save";
      }
    });
  const box=$("#planChoices");
  $("#submit").disabled=true;
  call("/model/catalog","POST",{version:c.version,provider:"chatgpt",account}).then(({choices})=>{
    if(!box.isConnected || !dialog.open) return;
    const available=choices.filter(([id])=>!c.models.some(m=>m.provider==="chatgpt" && m.model===id));
    if(!available.length){
      box.textContent=choices.length?"All listed versions are already connected. Use Choose models by task.":"OpenAI listed no eligible models. Check your plan or try again later.";
      return;
    }
    box.innerHTML=select("model","Model and version",available.map(([id,name])=>[id,name===id?id:name+" · "+id]),available[0][0])+'<small></small>';
    const menu=box.querySelector("select");
    menu.onchange=()=>box.querySelector("small").textContent="Model ID · "+menu.value;
    menu.onchange();
    $("#submit").disabled=false;
  }).catch(err=>{box.textContent=err.message;});
}
function planSignOut(){
  const c=appInfo.model;
  modal("Sign out of ChatGPT?","<p>This removes all ChatGPT plan models. Tasks assigned to them will turn off. Other providers and your saved drafts stay in place. The account name stays available for sign-in.</p>",
    "Sign out",async()=>{
      const out=await call("/model/sign-out","POST",{version:c.version,account:c.plan.active});
      appInfo.model=out.model;
      render();
      if(!out.revoked){
        modal("Signed out on this computer","<p>OpenAI didn’t confirm revocation. Disconnect Rental Issues Board in your ChatGPT settings.</p>","Got it",()=>true);
        return false;
      }
      info("Signed out of ChatGPT");
    });
}
function openPlan(result){
  toSection("ai");
  const c=appInfo.model;
  if(!c?.plan || !prefs().ai) return;
  if(result==="welcome" && c.plan.active){
    modal("You’re using your ChatGPT plan","<p>Eligible requests use your ChatGPT allowance or credits. Choose a model next. "+usageLink+"</p>","Got it",()=>{
      choosePlanModel();
      return false;
    });
  }else if(result==="ready" && c.plan.active) choosePlanModel();
  else subscriptions(({declined:"Plan usage wasn’t approved. You can try again or choose another option.",expired:"That sign-in expired. Start again here.",failed:"We couldn’t verify your account. Try signing in again."})[result]);
}

function modelPanel(){
  if(local || !appInfo?.model || !managesBoard()) return "";
  const c=appInfo.model, connected=c.models.length>0, enabled=prefs().ai;
  const overrides=Object.keys(modelTasks).filter(task=>c.routes[task]);
  return '<section class="panel model-panel"><h3>AI for this board</h3>'+
    (!connected ? '<p>Optional. Get help prioritizing repairs, reviewing issues and writing updates. Connect one model to get started.</p>' :
      '<p><strong>Default · '+esc(c.model?modelName(c):"Off")+'</strong></p>'+
      (overrides.length?'<ul>'+overrides.map(task=>'<li>'+modelTasks[task]+' · '+esc(modelFor(c,task)?modelName(modelFor(c,task)):"Off")+'</li>').join("")+'</ul>':"<p>All tasks follow the default. You choose when to ask for help.</p>"))+
    (enabled?'<div class="flex">'+(connected?btn("modelRoutes","Choose models by task","cta"):"")+
      (appInfo.hosted?"":btn("subscriptions","Use my existing subscription","pill"))+
      btn("modelSetup","Connect an API key","pill")+
      (appInfo.hosted?"":btn("modelLocal","Run AI locally","pill"))+'</div>':"")+
    planControls(c,enabled)+
    c.models.map(m=>'<div class="line"><span>'+esc(modelName(m))+'</span>'+
      (enabled && modelFamily(m.provider,m.model)?btn("addVersion","Add another version","pill",{id:m.id}):"")+
      btn("modelDisconnect","Disconnect model","pill",{id:m.id})+'</div>').join("")+'</section>';
}
function editModelRoutes(){
  const c=appInfo.model;
  const choices=[["off","Off"],...c.models.map(m=>[m.id,modelName(m)]).sort((a,b)=>a[1].localeCompare(b[1]))];
  modal("Choose models by task",
    '<p>Set a default for this board. Change only the tasks that need another model, or choose Off to handle them yourself.</p>'+
    select("default","Default model",choices,c.routes.default)+
    Object.entries(modelTasks).map(([task,label])=>select(task,label,[["","Follow default"],...choices],c.routes[task] || "")).join("")+
    '<p>These choices apply to requests made in the board. Connected AI apps use their own settings.</p>',
    "Save choices",async routes=>{
      appInfo.model=await call("/model","POST",{action:"routes",routes,version:c.version});
      info("Model choices saved");
    });
  // A phone may clip the part of a dated ID that distinguishes two versions.
  const measure=document.createElement("canvas").getContext("2d");
  const update=()=>{
    const field=$('#content [name="default"]');
    for(const opt of document.querySelectorAll('#content select option[value=""]'))
      opt.textContent="Default · "+field.selectedOptions[0].textContent;
    for(const menu of document.querySelectorAll("#content select")){
      const selected=c.models.find(m=>m.id===menu.value);
      const note=menu.nextElementSibling;
      note.textContent=selected?selected.model:"";
      measure.font=getComputedStyle(menu).font;
      note.hidden=!selected || measure.measureText(menu.selectedOptions[0].textContent).width<=menu.clientWidth-54;
    }
  };
  for(const menu of document.querySelectorAll("#content select")){
    menu.after(document.createElement("small"));
    menu.onchange=update;
  }
  update();
}
function disconnectModel(id){
  const c=appInfo.model,m=c.models.find(entry=>entry.id===id);
  if(!m) return;
  const affected=Object.keys(modelTasks).filter(task=>modelFor(c,task)?.id===id).map(task=>modelTasks[task]);
  modal("Disconnect model?","<p>Remove "+esc(modelName(m))+"? Other versions keep their saved keys. Existing drafts stay on the board.</p>"+
    (affected.length?"<p>These tasks will turn off until you assign another model.</p><ul>"+affected.map(t=>"<li>"+t+"</li>").join("")+"</ul>":""),"Disconnect",async()=>{
      appInfo.model=await call("/model","POST",{version:c.version,id,disconnect:true});
      info("Model disconnected");
    });
}
function configureModel(source,initial="openai"){
  const version=appInfo.model.version;
  modal(source?"Add another version":initial==="ollama"?"Run AI locally":"Connect an API key",
    (source?'<p>Use the saved '+esc(source.destination)+' key for <b>'+esc(source.model)+'</b>. Your current task choices will stay the same.</p>':
    (appInfo.model.routes.default?"<p>Choose which tasks use this model after saving. Entering the same model again updates its key.</p>":"<p>Your first model becomes the default. It only runs when you ask.</p>")+
    select("provider","Where is your model?",[["ollama","Ollama on this computer"],["openai","OpenAI"],["anthropic","Anthropic (Claude)"],["gemini","Google Gemini"],["xai","xAI (Grok)"],["compatible","Other OpenAI-compatible server"]].filter(([id])=>!appInfo.hosted || !["ollama","compatible"].includes(id)),initial))+
    '<div id="modelFields"></div><p id="modelHint" role="status"></p>'+
    '<p>We’ll test with “Reply with the single word Ready.” This uses no board data. Your provider may charge for the test.</p>',
    "Test and save",async f=>{
      const hint=$("#modelHint"), stop=new AbortController();
      const cancel=()=>stop.abort();
      dialog.addEventListener("close",cancel,{once:true});
      $("#content").inert=true;
      $("#submit").textContent="Testing…";
      hint.textContent="Waiting for a reply. Close this window to cancel. Your current connection stays in place if the test fails.";
      try{
        const config=source?{sourceId:source.id,provider:source.provider,model:f.model}:f;
        appInfo.model=await call("/model","POST",{...config,action:"add",version},stop.signal);
        info(appInfo.model.model?"Model connected":"Model connected. Choose models by task to turn it on.");
      }finally{
        dialog.removeEventListener("close",cancel);
        if(hint.isConnected){
          $("#content").inert=false;
          $("#submit").textContent="Test and save";
          hint.textContent="";
        }
      }
    });
  if(source){
    $("#modelFields").innerHTML='<div id="catalog"></div>'+input("model","Exact model ID");
    findModels(null,source);
    return;
  }
  const provider=$('#content [name="provider"]');
  provider.onchange=async()=>{
    const kind=provider.value, localModel=kind==="ollama",custom=kind==="compatible";
    $("#modelFields").innerHTML=(custom ? input("base","Base URL including the API version, such as https://example.com/v1","","url"):"")+
      (localModel?'<label>Model<input list="localModels" required name="model" autocomplete="off"></label><datalist id="localModels"></datalist>':
        '<label>API key'+(custom?" (optional on this computer)":"")+'<input name="key" type="password" autocomplete="new-password" '+(custom?"":"required")+"></label>"+
        (custom?"":btn("findModels","Find models","pill",{version})+'<div id="catalog"></div>')+
        input("model","Model ID from your provider"));
    const hint=$("#modelHint");
    hint.textContent=appInfo.hosted?"Enter your provider’s API key. This workspace stores it on the server.":localModel?"Looking for installed models…":"Use your provider’s API key here. For ChatGPT plan access, choose Use my existing subscription. The key stays in a private file on the board server.";
    if(custom) $('#modelFields [name="base"]').oninput=()=>$('#modelFields [name="key"]').value="";
    if(!localModel && !custom) $('#modelFields [name="key"]').oninput=()=>{
      $("#catalog").replaceChildren();
      $('#modelFields [name="model"]').closest("label").hidden=false;
      $('#modelFields [name="model"]').value="";
      $('#modelFields [name="model"]').required=true;
      hint.textContent="Choose Find models or enter the exact model ID.";
    };
    if(!localModel) return;
    const field=$('#modelFields [name="model"]');
    try{
      const {models}=await get("/model/local");
      if(!field.isConnected) return;
      $("#localModels").innerHTML=options(models,"");
      if(models.length===1 && !field.value) field.value=models[0];
      hint.textContent=models.length?"Pick an installed model or type its name.":"Install a chat model in Ollama first, then reopen this window.";
    }catch{
      if(field.isConnected) hint.textContent="Start Ollama on the board computer and enter your model name. Or choose another provider above.";
    }
  };
  provider.onchange();
}
// Provider catalogs mix chat models with speech, image and embedding tools.
// Filter only the initial view. A search always includes every returned ID.
function otherModelType(id){
  return /(?:^|[-/_.])(tts|asr|audio|live|realtime|transcribe|whisper|video|image|embedding|embeddings|imagen|veo|nano-banana|lyria|moderation|robotics|computer-use|dall-e|sora|imagine)(?:$|[-/_.])/i.test(id);
}
async function findModels(button,source){
  const keyField=$('#modelFields [name="key"]'),key=keyField?.value;
  const provider=source?.provider || $('#content [name="provider"]').value;
  const box=$("#catalog"),hint=$("#modelHint"),field=$('#modelFields [name="model"]');
  if(!source && !key){hint.textContent="Enter your provider API key first.";keyField.focus();return;}
  if(box.querySelector("select")){box.querySelector("input").focus();return;}
  const version=button?.dataset.version ?? appInfo.model.version;
  const credentials=source?{sourceId:source.id}:{key};
  if(button) button.disabled=true;
  hint.textContent="Checking your provider’s model list…";
  const current=()=>box.isConnected && dialog.open && keyField?.value===key && !$("#content").inert;
  try{
    const {models}=await call("/model/catalog","POST",{provider,...credentials,version});
    if(!current()) return;
    const available=models.filter(id=>!source || !appInfo.model.models.some(m=>m.provider===provider && m.model===id));
    if(!available.length){hint.textContent="No more models listed. You can still type an exact model ID.";return;}
    const other=available.filter(otherModelType).length;
    const shortList=other && other<available.length;
    box.innerHTML='<label>Search models<input id="modelSearch" placeholder="Type a name or version" autocomplete="off"></label>'+
      (shortList?'<label><input type="checkbox" id="allModelTypes"> Show all '+available.length+' models, including other formats</label>':"")+
      '<label>Model and version<select></select></label><p id="exactModel"></p>';
    const search=box.querySelector("input"),menu=box.querySelector("select"),preview=$("#exactModel");
    const label=field.closest("label"),showAll=box.querySelector("#allModelTypes");
    const rows=available.map(id=>[id,modelFamily(provider,id)+" · "+id]).sort((a,b)=>a[1].localeCompare(b[1],undefined,{numeric:true}));
    function choose(){
      const manual=menu.selectedIndex===menu.options.length-1;
      label.hidden=!manual;
      menu.required=!manual;
      field.required=manual;
      field.value=manual?"":menu.value;
      preview.textContent=field.value?"Model ID · "+field.value:"";
      if(manual) field.focus();
    }
    function filter(keepTyped=false){
      const terms=search.value.toLowerCase().trim().split(/[\s.-]+/);
      const shown=rows.filter(([id,name])=>search.value.trim()
        ?terms.every(t=>name.toLowerCase().includes(t))
        :!showAll || showAll.checked || !otherModelType(id));
      menu.innerHTML=options([["",shown.length?"Choose a version":"No matches"],...shown,["","Enter a model ID myself"]],"");
      if(keepTyped){
        menu.selectedIndex=menu.options.length-1;
        return;
      }
      menu.selectedIndex=0;
      choose();
    }
    menu.onchange=choose;
    search.oninput=()=>filter();
    if(showAll)showAll.onchange=()=>{
      const selected=menu.value;
      filter(!label.hidden && !!field.value);
      if(selected && [...menu.options].some(opt=>opt.value===selected)){
        menu.value=selected;
        choose();
      }
    };
    filter(!!field.value);
    hint.textContent=shortList?"Showing likely text models first. Search includes every format. Test and save checks that your choice can reply.":"Choose a text model. Test and save checks that this version can reply.";
  }catch(err){if(current()) hint.textContent=err.message+" You can also enter a model ID directly.";}
  finally{if(button) button.disabled=false;}
}
function taskModel(task,config=appInfo?.model){
  if(local || restored || sampleMode || !prefs().ai || account()?.role==="viewer") return;
  return modelFor(config,task);
}
function writingHelp(r,task,config){
  const c=taskModel(task,config);
  if(!c || r.hold) return "";
  return '<section class="writing-help"><b>'+esc(c.model)+'</b>'+planNote(c)+'<p>Only the audience and the text you type above go to '+esc(c.destination)+'. Leave out guest names and access codes.</p>'+
    btn("suggestText","Suggest wording","pill",{version:config.version})+'<div id="suggestion" role="status"></div></section>';
}
function helpButton(task){
  return taskModel(task)?btn("askModel",modelTasks[task],"pill",{task}):"";
}
function factsPanel(task,facts=""){
  const c=taskModel(task);
  if(!c) return "";
  return '<div class="writing-help"><b>'+esc(modelName(c))+'</b>'+planNote(c)+
    '<p>Review what goes to this model. Remove names, contact details and access codes.</p>'+
    '<label>Facts to share<textarea id="aiFacts" maxlength="5000" placeholder="Type just the details you want to share">'+esc(facts)+'</textarea></label>'+
    btn("askFacts","Ask for a suggestion","pill",{task,version:appInfo.model.version})+
    '<div id="aiResult" class="review-text" role="status"></div></div>';
}
function intakeHelp(task){
  return taskModel(task)?'<details><summary>'+modelTasks[task]+' with AI</summary>'+factsPanel(task)+'</details>':"";
}
function reviewFacts(task){
  const brief=task==="brief";
  const rows=brief ? attention(active()).filter(r=>!r.hold).slice(0,12) : [selected()];
  if(!taskModel(task) || !rows.length || rows.some(r=>!r || r.hold)) return;
  const facts=rows.map((r,i)=>{
    const title=(i+1)+". "+r.item+" · "+priorities[r.severity]+" · "+stage(r.state)+(r.due?" · "+due(r):"");
    if(brief) return title;
    const recent=r.events.slice(r.events.findLastIndex(e=>e.kind==="closed")+1);
    const notes=recent.filter(e=>e.note && !e.signal && e.source!=="Hospitable" &&
      !(e.kind==="correction" && (e.stay || e.note.startsWith("Linked to stay "))) &&
      ["report","correction","investigating","waiting","follow-up","status"].includes(e.kind)).slice(-5);
    return [title,...notes.map(e=>e.note.slice(0,900))].join("\n");
  }).join("\n").slice(0,5000);
  modal(modelTasks[task],(brief?"<p>Up to 12 open issues in board order. Issues on hold are skipped.</p>":"")+factsPanel(task,facts),"",null);
  $("#aiResult").targets=rows.map(({home,item})=>({home,item}));
}
async function askFacts(button){
  const {task,version}=button.dataset,box=$("#aiResult"),field=$("#aiFacts"),facts=field.value;
  if(!facts.trim()){box.textContent="Add a few facts to share first.";field.focus();return;}
  const targets=box.targets;
  const context=task==="brief"?{targets}:targets?.[0];
  button.disabled=true;
  box.textContent="Waiting for the model…";
  try{
    const out=await call("/model/assist","POST",{task,version,facts,...context});
    if(!box.isConnected || !dialog.open) return;
    box.textContent="Your facts changed. Ask again to update the suggestion.";
    if(field.value===facts){
      const added=addedDetails(facts,out.text);
      box.textContent="Suggestion · Check before acting\n"+out.text;
      if(added.length){
        const warning=document.createElement("p");
        warning.className="warning";
        warning.textContent="Check these new details before acting · "+added.join(", ");
        box.prepend(warning);
      }
    }
    box.scrollIntoView({block:"nearest"});
  }catch(err){box.textContent=err.message;}
  finally{button.disabled=false;}
}
async function suggestText(button){
  const box=$("#suggestion"),note=$('#content [name="note"]'),audience=$('#content [name="audience"]');
  const r=selected(), facts=note.value, recipient=audience.value;
  if(!facts.trim()){box.textContent="Enter the facts in Message first.";note.focus();return;}
  button.disabled=true;
  box.textContent="Writing a suggestion…";
  try{
    const out=await call("/model/draft","POST",{home:r.home,item:r.item,audience:recipient,facts,version:button.dataset.version});
    if(!box.isConnected || !dialog.open) return;
    if(note.value!==facts || audience.value!==recipient){box.textContent="Your input changed. Request a new suggestion.";return;}
    const added=addedDetails(facts,out.text);
    const offer=()=>{
      box.innerHTML='<b>Suggested message</b><p class="review-text">'+esc(out.text)+'</p>'+
        (added.length ? '<p class="warning"><b>New details to check</b><br>'+added.map(esc).join("<br>")+'</p>' : "")+
        '<p>Check dates, times and promises. You can edit the draft before saving. Saving a draft won’t contact the recipient.</p>'+btn("useText","Use this wording");
      box.querySelector("button").onclick=apply;
    };
    const apply=()=>{
      if(note.value!==facts || audience.value!==recipient){box.textContent="Your input changed. Request a new suggestion.";return;}
      note.value=out.text;
      box.innerHTML=(added.length?'<p class="warning">Check these details before saving · '+added.map(esc).join("<br>")+'</p>':'<p>Check the final wording before saving.</p>')+btn("undoText","Restore my text");
      box.querySelector("button").onclick=()=>{
        if(note.value!==out.text){box.textContent="Your message changed. Your original text was "+facts;return;}
        note.value=facts;offer();note.focus();
      };
      note.focus();
    };
    offer();
    box.scrollIntoView({block:"nearest"});
  }catch(err){ box.textContent=err.message; }
  finally{button.disabled=false;}
}

function aiSection(db) {
  if(appInfo?.hosted) return modelPanel()+"<p>Connect a provider using its API key. Personal subscriptions, desktop connectors and local models require a self-hosted board.</p>";
  if(!managesBoard()) return "";
  const seen = healthData?.ai || [];
  let html =
    modelPanel()+'<h3>Connect an AI app</h3><p>Choose your model inside the app. Connected apps can read issues and guest reports and make changes. Only connect apps you trust.</p>' +
    (seen.length
      ? lines(
          seen.map((a) => [
            a.client,
            "Last used " + ago(a.last_seen) + " ago · " + a.writes + (a.writes === 1 ? " change" : " changes") + (a.last_error ? " · Last error: " + a.last_error : ""),
          ]),
        )
      : "<p>No connected app has used this board yet.</p>");
  if (!appInfo)
    return (
      html +
      panel(
        "Open the Issues Board app",
        "Your AI connects through the app on this computer. Double-click install.command, then come back to this page in the app.",
      )
    );
  const desktop = JSON.stringify(
    { mcpServers: { "issues-board": { command: appInfo.node, args: [appInfo.mcp], env: { RENTAL_ISSUES_DIR: appInfo.dir } } } },
    null,
    2,
  );
  const shell=value=>"'"+value.replaceAll("'","'\\''")+"'";
  const grok="grok mcp add issues-board --env RENTAL_ISSUES_DIR="+shell(appInfo.dir)+" -- "+shell(appInfo.node)+" "+shell(appInfo.mcp);
  const q = JSON.stringify;
  const code =
    "claude mcp add issues-board --scope user --env RENTAL_ISSUES_DIR=" + shell(appInfo.dir) + " -- " + shell(appInfo.node) + " " + shell(appInfo.mcp);
  const codex = "codex mcp add issues-board --env RENTAL_ISSUES_DIR=" + shell(appInfo.dir) + " -- " + shell(appInfo.node) + " " + shell(appInfo.mcp);
  const toml =
    "[mcp_servers.issues-board]\ncommand = " + q(appInfo.node) + "\nargs = [" + q(appInfo.mcp) + "]\nenv = { RENTAL_ISSUES_DIR = " + q(appInfo.dir) + " }";
  const block = (title, how, id, text) =>
    "<h3>" + esc(title) + "</h3><p>" + how + '</p><pre id="' + id + '">' + esc(text) + "</pre>" + btn("copy", "Copy", "pill", { target: id });
  return (
    html +
    '<details class="aiapps"><summary>Set up Claude, Grok Build, Codex or another MCP app</summary>' +
    block("Claude Desktop", "Open Settings → Developer → Edit Config. For an empty file, paste the full text below. If you already have connections, add just the issues-board entry under mcpServers. Save and restart Claude.", "cfgDesktop", desktop) +
    block("Claude Code", "Paste this into Terminal once.", "cfgCode", code) +
    block("Grok Build", "Sign in to Grok Build on this Mac with an eligible account. Paste this into Terminal once. Reopen Grok Build and ask what’s open at your homes.", "cfgGrok", grok) +
    block("Codex", "Paste this into Terminal once. It works for the Codex app, command line and editor extension.", "cfgCodex", codex) +
    "<details><summary>Codex without Terminal</summary><p>Open ~/.codex/config.toml and add:</p><pre id=\"cfgToml\">" +
    esc(toml) +
    "</pre>" +
    btn("copy", "Copy", "pill", { target: "cfgToml" }) +
    "</details></details>" +
    "<h3>Try asking</h3>" +
    lines([
      ["“Check the issues board for new guest problems and add the real ones.”", "Your AI reads what guests wrote and puts real problems on the board, linked to the stay."],
      ["“What's still open at my homes, and who owns it?”", "A quick rundown of the board."],
      ["“The issues board seems broken. Check its health and tell me how to fix it.”", "Your AI reads the Health log below and walks you through the fix."],
    ])
  );
}

function healthSection() {
  if (local)
    return panel(
      "Health needs the app",
      "This file does not sync in the background. Only the server edition has a sync log.",
    );
  const h = healthData;
  if (!h) return "<p>Loading…</p>";
  const r = h.runs[0];
  const sync = !h.hospitable.connected
    ? status(null, "Hospitable sync", "Not connected. Connect Hospitable above to read guest messages and reviews.")
    : !r
      ? status(null, "Hospitable sync", "The first sync starts within a minute.")
      : r.status === "running"
        ? status(null, "Hospitable sync", "Running now · started " + ago(r.started) + " ago")
        : status(
            r.status === "ok",
            "Hospitable sync",
            (r.status === "ok" ? "Last sync " : "Failed ") +
              ago(r.finished || r.started) +
              " ago" +
              (r.error ? " · " + r.error : "") +
              " · runs every " +
              h.app.every_minutes +
              " minutes while the app is running",
          );
  return (
    status(true, "Board app", "Running since " + date(h.app.started) + " · version " + h.app.version) +
    (appInfo?.hosted ? status(true,"Hosted workspace","You can close this browser. The board runs on the server.") : status(
      h.keep_running.installed ? true : false,
      "Starts by itself",
      h.keep_running.installed
        ? "Installed. It starts when you log in and restarts if it stops."
        : "Not installed. The board stops when you close its window. See Keep it running.",
    )) +
    sync +
    (appInfo?.hosted ? status(h.backups.offsite ? Date.now()-Date.parse(h.backups.offsite)<36*3600000 : null,
      "Encrypted server backup",h.backups.offsite ? "Last saved "+date(h.backups.offsite) : "No successful upload recorded yet.") : "") +
    status(
      h.backups.count ? true : null,
      "Daily backups",
      h.backups.count ? h.backups.count + " kept · latest " + h.backups.latest.replace(/^issues-|\.json$/g, "") : "The first backup is made once you add a home.",
    ) +
    status(null,"Default AI model",!prefs().ai ? "AI tools are off" : appInfo?.model?.model ?
      appInfo.model.model+" · "+appInfo.model.destination+" · Tested when saved" : appInfo?.model?.models?.length?"Default off. See individual choices under Your AI.":"Optional. Choose a model under Your AI.")+
    status(h.ai.length ? true : null, "AI apps", h.ai.length ? h.ai.map((a) => a.client + " " + ago(a.last_seen) + " ago").join(" · ") : "None connected yet") +
    '<div class="line">' +
    btn("copyHealth", "Copy for my AI", "cta") +
    (h.hospitable.connected ? btn("syncNow", "Sync now") : "") +
    "</div><p><small>Paste the copy into Claude or Codex and ask what to fix. It holds no passwords, tokens or guest messages.</small></p>" +
    "<h3>Recent syncs</h3>" +
    (h.runs.length
      ? h.runs
          .map(
            (x) =>
              '<details class="run"><summary><span class="dot ' +
              (x.status === "ok" ? "green" : x.status === "error" ? "red" : "") +
              '"></span>' +
              esc(date(x.started)) +
              " · " +
              esc(x.status) +
              (x.error ? " · " + esc(x.error) : x.summary?.new_signals ? " · " + x.summary.new_signals + " new from guests" : "") +
              "</summary><pre>" +
              esc(x.trace.map((t) => t.at.slice(11, 19) + " " + t.step + (t.detail ? " · " + t.detail : "")).join("\n") || "No steps recorded") +
              "</pre></details>",
          )
          .join("")
      : "<p>No syncs yet.</p>") +
    "<p><small>Data folder · " +
    esc(h.app.data) +
    "</small></p>"
  );
}

function runningSection() {
  if(local) return lines([
    ["Reopen the same file", "Open this file in the same folder and Chrome profile each time. Use a regular window. Incognito mode can erase your work when you close it."],
    ["Save a backup yourself", "This file has no automatic backups. Choose Backup below after important changes and before moving the file or clearing browser data."],
    ["Moving to another computer?", "Copy the HTML file and your latest backup. Open the HTML file and choose Restore a backup. Check your repairs before removing the old copy."],
  ]);
  if(appInfo?.hosted) return panel("Your board runs on a server","You can close your browser. When Hospitable is connected, the server checks for updates even while your computer is off. Check Health for the last sync.");
  const installed = healthData?.keep_running.installed;
  return (
    "<p>The board is a small app on this computer. Your homes, issues and guest messages stay here. For it to keep watching:</p>" +
    lines([
      [
        (installed ? "✓ " : "1. ") + "Install it once",
        installed
          ? "It starts when you log in and restarts on its own if it stops."
          : "Right now it only runs while its window is open. Double-click install.command in the Issues Board folder so it starts when you log in.",
      ],
      [
        "2. Keep this computer on",
        "Syncing only happens while the computer is awake. A desktop Mac that stays on works best. On a laptop it catches up a few minutes after you open the lid.",
      ],
      ["3. Keep your Hospitable token", "If Hospitable stops accepting it, Health turns red. Create a new token in Hospitable and paste it under Hospitable above."],
      ["4. Keep a copy elsewhere", "The app keeps 30 days of daily backups on this computer. Download one now and then to a drive or cloud folder."],

    ])
  );
}

function render() {
  if (view!=="board" || tab!=="active") { choosing = false; picked.clear(); }
  const db = active();
  applyBrand(profileOf(db));
  if (!current()) property = db.homes[0]?.name || "";
  const focused = document.activeElement?.id;
  const caret = document.activeElement?.selectionStart;
  $("#mode").textContent = restored
    ? "Leave preview"
    : sampleMode
      ? "Use my homes"
      : "View sample";
  document.body.classList.toggle("wide", view === "board");
  document.body.classList.toggle("first-repair", view==="today" && firstRepair(db));
  document.body.classList.toggle("starting", !restored && !db.homes.length && view!=="settings" && view!=="guide");
  $("nav [data-a=capture]").disabled = !db.homes.length;
  document
    .querySelectorAll("nav button[data-a]")
    .forEach((b) =>
      b.setAttribute("aria-current", b.dataset.a === view || (b.dataset.a === "board" && view === "detail")),
    );
  let html = "";
  if (!db.homes.length && view !== "settings" && view !== "guide") html = firstVisit();
  else if (view === "today") html = todayView(db);
  else if (view === "board") html = boardView(db);
  else if (view === "detail") html = detailView();
  else if (view === "guide") html = guideView(db);
  else if (view === "settings") html = settingsView(db);
  if (restored) {
    const homes = db.homes.length, issues = attention(db,true).length;
    const conflicts = db.homes.filter(h=>live.homes.some(x=>x.name.toLowerCase()===h.name.toLowerCase() ||
      (h.hospitable && x.hospitable===h.hospitable)));
    const warning = db.sample ? "Sample backups are for practice only." :
      !homes ? "This backup has no homes." :
      conflicts.length ? "Already on your board: "+esc(conflicts.map(h=>h.name).join(", "))+
        ". To protect your work, you can preview this file or download it, but you can’t add it twice." : "";
    html = '<section class="panel" aria-label="Backup preview"><h2>Backup opened · Preview only</h2><p>'+
      homes+' home'+(homes===1?'':'s')+' · '+issues+' issue'+(issues===1?'':'s')+
      ' including closed issues. Your saved board hasn’t changed.</p>'+
      (warning ? '<p class="warning">'+warning+'</p>' : '')+'<div class="flex">'+
      (!warning ? btn("adopt","Restore into My homes","cta") : "")+
      btn("switch","Leave without saving")+"</div></section>"+(homes ? html : "");
  }
  if (sampleMode && !restored) html = '<p class="practice">Sample board · Reload to reset practice changes.</p>'+html;
  $("main").innerHTML = html;
  const portal=$("#billingPortal");
  if(portal)portal.onclick=()=>act(async()=>{
    const {url}=await call("/billing/portal");
    if(new URL(url).origin!=="https://billing.stripe.com")throw Error("Check your billing link.");
    location.assign(url);
  });
  refreshUpdates();
  if (account()) {
    const {name,role} = account();
    $("#account").hidden = false;
    $("#account").innerHTML = "<span>"+esc(name)+" · "+(role==="viewer" ? "Read only" : role)+"</span>" +
      btn("logout","Sign out")+'<datalist id="members">'+options(appInfo.members,"")+"</datalist>";
    if (role!=="admin") {
      for (const b of document.querySelectorAll("[data-a]")) {
        if (["settings","backup","setupFile","health","ai","hospitable","setup","home","syncNow"].includes(b.dataset.a)) b.hidden = true;
        if (role==="viewer" && !["today","board","guide","detail","expand","filters","clear","removeFilter","dates","layout","urgent","overdue","archive","tab","jump","tile","house","guests","moreSignals","copyDraft","switch","logout","dismissError"].includes(b.dataset.a)) b.hidden = true;
      }
      if (role==="viewer") {
        document.querySelectorAll("[draggable]").forEach(el=>el.draggable=false);
        document.querySelectorAll("#dStay,#dState,#dCat").forEach(el=>el.disabled=true);
      }
      if (!db.homes.length) $("main").innerHTML = panel("Waiting for homes","Your administrator can add homes in Settings.");
    }
  }
  wireHints();
  if ($("#dStay"))
    $("#dStay").onchange = (e) => {
      const st = eventStay(staysAt(focus.home).find((x) => x.id === e.target.value));
      if (st)
        act(() =>
          commit(focus.home, [{ kind: "correction", item: focus.item, note: "Linked to a guest stay", stay: st }], "Stay linked"),
        );
    };
  for (const [id, set] of [
    ["replyFilter",v=>{replyFilter=v;allSignals=false;}],
    ["fHome", (v) => {fHome=v;replyFilter="";}],
    ["fOwner", (v) => (fOwner = v)],
    ["fCat", (v) => (fCat = v)],
    ["fWork", (v) => (fWork = v)],
    ["fOutcome", (v) => (fOutcome = v)],
    ["learningHome",(v)=>(learningHome=v)],
  ])
    if ($("#" + id))
      $("#" + id).onchange = (e) => {
        set(e.target.value);
        render();
      };
  if ($("#search"))
    $("#search").oninput = (e) => {
      q = e.target.value;
      render();
    };
  if ($("#sHome"))
    $("#sHome").onchange = (e) => {
      property = e.target.value;
      render();
    };
  if ($("#dState"))
    $("#dState").onchange = (e) => move(focus.home, focus.item, e.target.value);
  if ($("#dCat"))
    $("#dCat").onchange = (e) =>
      act(() =>
        commit(focus.home, [{ kind: "category", item: focus.item, cause: e.target.value, note: "Category set to " + e.target.value }], "Category saved"),
      );
  if (choosing) {
    document.querySelectorAll(".kcard").forEach(el=>el.draggable=false);
    if ($('[data-a="reviewGroup"]')) $('[data-a="reviewGroup"]').disabled = !picked.size;
  } else if (account()?.role !== "viewer") wireDrag();
  if (focused && document.getElementById(focused)) {
    const el = document.getElementById(focused);
    el.focus();
    if (caret != null && el.setSelectionRange) el.setSelectionRange(caret, caret);
  }
}

async function act(fn) {
  try {
    await fn();
  } catch (err) {
    $("#failureText").textContent = err.message;
    $("#failure").hidden = false;
  }
  render();
}
const move = (name, item, st) => {
  const r = board(active(), name).find((x) => x.item === item);
  if (!r || r.state === st) return;
  if (st === "waiting" && prefs().waits.length) {
    modal(stage(st), select("reason","Waiting for",[["","Choose a reason"], ...prefs().waits],""), "Move issue", async f => {
      if (!f.reason) throw Error("Choose a waiting reason.");
      await commit(name,[{kind:"status",item,state:st,waitingFor:f.reason,note:stage(st)+" · "+f.reason}],"Moved to "+stage(st));
    });
    dialog.addEventListener("close",render,{once:true});
    return;
  }
  act(() =>
    commit(name, [{ kind: "status", item, state: st, note: "Moved to " + stage(st) }], "Moved to " + stage(st)),
  );
};
function wireDrag() {
  document.querySelectorAll(".kcard").forEach((card) => {
    card.ondragstart = (e) => {
      if (e.target !== card) return;
      dragging = { home: card.dataset.home, item: card.dataset.item };
      e.dataTransfer.effectAllowed = "move";
      e.dataTransfer.setData("text/plain", card.dataset.item);
      card.classList.add("dragging");
    };
    card.ondragend = () => {
      dragging = null;
      card.classList.remove("dragging");
      document.querySelectorAll(".col.over").forEach((c) => c.classList.remove("over"));
    };
  });
  document.querySelectorAll(".col").forEach((col) => {
    col.ondragover = (e) => {
      if (!dragging) return;
      e.preventDefault();
      col.classList.add("over");
    };
    col.ondragleave = (e) => {
      if (!col.contains(e.relatedTarget)) col.classList.remove("over");
    };
    col.ondrop = (e) => {
      if (!dragging) return;
      e.preventDefault();
      const d = dragging;
      dragging = null;
      move(d.home, d.item, col.dataset.state);
    };
  });
}

function download(name, text) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}

function capture(again = false) {
  const db = active();
  if (!db.homes.length) return go("today");
  const r = again ? selected() : null;
  const start = r?.home || focus?.home || fHome || property || db.homes[0].name;
  modal(
    again ? "Related report" : "Capture issue",
    (sampleMode && !restored && !again ? '<p class="warning">Practice only. Choose Use my homes for real issues.</p>' : "")+
    (r
      ? "<p><b>" + esc(r.item) + "</b> · " + esc(r.home) + "</p>"
      : select("home", "Home", db.homes.map((h) => h.name), start) +
        '<label>What’s wrong?<input name="item" required maxlength="200" placeholder="Leaking tap" list="known" autocomplete="off"></label><datalist id="known"></datalist>') +
      '<label>What happened?<textarea name="note" required maxlength="5000" placeholder="The tap drips even when turned off."></textarea></label>' +
      '<div id="stayPick"></div>' +
      '<div class="two">' +
      causeSelect("cause", r?.cause || causes[0]) +
      input("owner", "Owner (optional)", r?.owner || "", "text", false) +
      "</div>" +
      select("severity","Priority",Object.entries(priorities),"normal") + (again?"":intakeHelp("triage")),
    again ? "Save" : "Capture issue",
    async (f) => {
      const name = r?.home || f.home;
      const item = r?.item || f.item.trim();
      const before = board(active(), name).find((x) => x.item === item);
      const row = { kind: "report", item, note: f.note.trim() };
      if (f.cause && categoriesOf(active()).includes(f.cause) && (f.cause !== causes[0] || before)) row.cause = f.cause;
      row.severity = f.severity;
      const st = f.stay && eventStay(staysAt(name).find((x) => x.id === f.stay));
      if (st) row.stay = st;
      const rows = [row];
      const owner = f.owner.trim();
      if (owner && (owner !== before?.owner || before.state === "resolved")) rows.push({ kind: "assign", item, owner, note: "Assigned to " + owner });
      await commit(name, rows, again ? "Saved" : "Issue captured");
      if (again) view = "detail";
    },
  );
  wireHints($("#content"));
  const homeSel = $("[name=home]"),
    itemIn = $("[name=item]"),
    causeSel = $("[name=cause]");
  // Link the report to a guest's stay: the one happening now is picked for you.
  const stays = () => {
    const name = r?.home || homeSel?.value;
    const list = staysAt(name);
    const pick = r?.stay ? "" : stayNow(name)?.id || "";
    $("#stayPick").innerHTML = list.length
      ? "<label>Guest stay<select name=\"stay\">" +
        options([["", "Not linked to a stay"], ...list.map((x) => [x.id, stayText(x)])], Date.parse(stayNow(name)?.arrival) <= Date.now() ? pick : "") +
        "</select></label>"
      : "";
  };
  stays();
  if (!homeSel) return;
  const known = () =>
    ($("#known").innerHTML = options(board(active(), homeSel.value).map((x) => x.item), ""));
  homeSel.onchange = () => {
    known();
    stays();
  };
  known();
  itemIn.oninput = () => {
    const hint = suggestCategory(active(), homeSel.value, itemIn.value);
    if (hint && causeSel.value === causes[0]) {
      causeSel.value = hint;
      causeSel.dispatchEvent(new Event("change"));
    }
  };
}

function record(a) {
  const r = selected();
  const follow = a === "follow",
    resolve = a === "resolve";
  const base = Date.parse(nextTime(r.home, r.item));
  modal(
    follow ? "Assign or reschedule" : resolve ? "Close with evidence" : "Update issue",
    "<p><b>" +
      esc(r.item) +
      "</b> · " +
      esc(r.home) +
      "</p><label>" +
      (resolve ? "What happened and how did you verify it?" : follow ? "What should they check?" : "Note") +
      '<textarea name="note" required maxlength="5000"></textarea></label>' +
      (resolve
        ? (r.drafts.length ? '<p class="warning">Closing removes pending updates from the queue. Their text stays in history.</p>' : "") + select("outcome","Outcome",Object.entries(outcomes),"resolved") +
          input("method","Action taken (optional)","","text",false) +
          '<label>Next time<textarea name="nextTime" maxlength="5000" placeholder="What should anyone try first next time?"></textarea></label><div class="two">' +
          causeSelect("cause", r.cause) +
          (prefs().ai ? select("aiOutcome", "Did your AI help?", [["", "—"], ...aiOutcomes], "") : "") +
          "</div>"
        : "") +
      (follow
        ? input("owner", "Owner", r.owner) +
          (r.due != null
            ? '<label class="check"><input type="checkbox" name="move"> Change check time · ' +
              esc(date(r.due, r.zone)) +
              "</label>"
            : "") +
          '<div id="timing" ' +
          (r.due != null ? "hidden" : "") +
          ">" +
          input("minutes", "Minutes from now", r.zone ? homeOf(r.home).rules.at(-1) : 30, "number") +
          '<p id="proposal"></p></div>'
        : "") +
      (a === "update"
        ? select("kind", "Record", [["correction", "Note"], ["investigating", "Investigating"], ...(canAccept(r) ? [["handoff", "Handoff accepted"]] : [])])
        : ""),
    follow ? "Save" : resolve ? "Resolve" : "Save",
    async (f) => {
      const kind = follow ? "follow-up" : resolve ? "closed" : f.kind;
      const row = { kind, item: r.item, note: f.note.trim() };
      if (resolve) {
        row.outcome = f.outcome;
        if (f.method.trim()) row.method = f.method.trim();
        if (f.cause !== r.cause) row.cause = f.cause;
        if (f.nextTime.trim()) row.nextTime = f.nextTime.trim();
        if (f.aiOutcome) row.aiOutcome = f.aiOutcome;
      }
      if (follow) {
        row.owner = f.owner.trim();
        if (!f.move && r.due != null) row.due = r.due;
        else {
          if (!Number.isInteger(+f.minutes) || +f.minutes < 1 || +f.minutes > 10080)
            throw Error("Enter 1 to 10080 minutes.");
          row.due = base + 60000 * Number(f.minutes);
        }
      }
      if (kind === "handoff" && !r.owner) throw Error("Assign an owner first.");
      await commit(r.home, [row], resolve ? outcomes[row.outcome] : "Saved");
    },
  );
  wireHints($("#content"));
  if (follow) {
    const timing = $("#timing"),
      minutes = $("[name=minutes]"),
      moveBox = $("[name=move]");
    const preview = () => {
      timing.hidden = !!moveBox && !moveBox.checked;
      minutes.disabled = timing.hidden;
      $("#proposal").textContent =
        +minutes.value >= 1 && +minutes.value <= 10080
          ? "New check · " + date(base + 60000 * Number(minutes.value), r.zone)
          : "Choose 1 to 10080 minutes";
    };
    if (moveBox) moveBox.onchange = preview;
    minutes.oninput = preview;
    preview();
  }
}
function extraText(e) {
  return Object.entries(e.extra || {})
    .map(([k, v]) => k + " · " + (typeof v === "string" ? v : JSON.stringify(v)))
    .join(" / ");
}

function importFile() {
  modal(
    "Import history",
    "<p>" +
      esc(property) +
      ' · CSV or JSON, one home per file</p><input aria-label="CSV or JSON file" type="file" accept=".csv,.json" id="csv">',
    "Preview",
    null,
  );
  const load = async (file) => {
    try {
      const format = file.name.toLowerCase().endsWith(".json") ? "JSON" : "CSV",
        key = format === "CSV" ? "mapping" : "jsonMapping";
      const rows = table(await file.text(), format),
        header = rows[0];
      modal(
        "Match columns",
        "<p>" +
          esc(property) +
          "</p>" +
          fields
            .map((k) => select(k, k, header, header.includes(current()[key]?.[k]) ? current()[key][k] : k))
            .join(""),
        "Preview",
        (map) => {
          const mapped = mappedEvents(rows, map);
          if (mapped.some((x) => x.property !== property))
            throw Error("Property mismatch. Choose the matching home or split the file.");
          const db = structuredClone(active()),
            added = ingest(db, mapped, format);
          db.homes.find((h) => h.name === property)[key] = map;
          const additions = db.events.slice(active().events.length);
          modal(
            "Check before importing",
            "<p>" +
              esc(property) +
              " · " +
              added +
              " new · " +
              (mapped.length - added) +
              " duplicates skipped</p>" +
              additions
                .map((x) =>
                  panel(
                    x.item + " · " + x.kind + (x.priorityMatch ? " · Urgent by rule" : ""),
                    date(x.time) +
                      " · " +
                      x.note +
                      (x.extra ? " · " + extraText(x) : "") +
                      (x.coverage === "unknown" ? " · History incomplete" : ""),
                  ),
                )
                .join(""),
            "Import",
            added
              ? async () => {
                  await save(db);
                  info(added + (added === 1 ? " event imported" : " events imported"));
                  view = "board";
                  tab = "active";
                }
              : null,
          );
          return false;
        },
      );
    } catch (err) {
      $(".error").textContent = err.message;
    }
  };
  $("#csv").onchange = (e) => {
    if (e.target.files[0]) load(e.target.files[0]);
  };
}

function downloadBoard(prefix) {
  const stamp = new Date().toISOString().replaceAll(":", "-").replace("T", "_");
  const name = prefix + "-" + stamp + ".json";
  const text = JSON.stringify(active(), null, 2);
  download(name, text);
  if (restored || sampleMode) return;
  if (!dialog.open) backups();
  const panel = $("#checkCopy");
  panel.hidden = false;
  $("#restoreOption").open = false;
  $("#copyName").textContent = name;
  const input = $("#savedCopy"), result = $("#copyResult");
  input.value = result.textContent = "";
  input.onchange = async () => {
    const file = input.files[0];
    if (!file) return;
    result.textContent = "Checking your file…";
    try {
      const saved = await file.text();
      if (file !== input.files[0]) return;
      if (saved !== text) {
        result.textContent = "This file doesn’t match the latest download. Choose the file named above or download a new copy.";
        return;
      }
      const db = validate(JSON.parse(saved));
      const homes = db.homes.length, issues = attention(db, true).length;
      result.textContent = "Backup checked. This file matches your download. " +
        homes + (homes === 1 ? " home" : " homes") + " · " +
        issues + (issues === 1 ? " issue" : " issues") + " including closed issues.";
    } catch {
      if (file === input.files[0]) result.textContent = "Couldn’t read this backup. Keep your board open and download another copy.";
    }
  };
  panel.scrollIntoView({block:"nearest"});
}
function backups() {
  modal(
    "Backup & restore",
    (active().homes.length ?
      '<p>Keep this file private. It includes homes, issue notes and drafts. It may also contain booking dates, codes, links and delivery receipts. Account keys and the guest inbox stay out.</p>' +
      btn("export", active().sample ? "Download sample" : "Download backup", "cta") +
      '<section id="checkCopy" hidden><h3>Check your download</h3>' +
      '<p>Look in Downloads or the folder you chose for <strong id="copyName"></strong></p>' +
      '<label>Choose that file to check it<input type="file" accept=".json" id="savedCopy"></label>' +
      '<p role="status" id="copyResult"></p><small>Checking a file won’t change your board.</small></section>' : "") +
      '<details open id="restoreOption"><summary>Restore a backup</summary>' +
      '<label>Open a backup<input type="file" accept=".json" id="restore"></label>' +
      '<p>You’ll see a preview before adding any homes.</p></details>',
    "",
    null,
  );
  $("#restore").onchange = async (e) => {
    try {
      const file = e.target.files[0];
      if (!file) return;
      const data=JSON.parse(await file.text());
      if(!dialog.open || !e.target.isConnected || e.target.files[0]!==file) return;
      if(data?.brand && data?.categories && !data?.homes)
        throw Error("That’s a setup file. Choose Use a setup file on the welcome screen or in Settings → Workflow.");
      restored = validate(data);
      property = "";
      dialog.close();
      go("today");
      $("main h2")?.scrollIntoView({block:"nearest"});
    } catch (err) {
      e.target.value = "";
      $(".error").textContent = err instanceof SyntaxError || err instanceof TypeError
        ? "Choose a JSON file saved with Download backup." : err.message;
    }
  };
}

function addHome() {
  modal(
    "Add a home",
    '<label>Home name<input required name="name" placeholder="For example, Lake House" maxlength="80" autocomplete="off"></label><label>Home time zone<input name="zone" required list="zones" value="'+esc(browserZone)+'"></label><datalist id="zones">'+options(Intl.supportedValuesOf("timeZone"),"")+'</datalist>' +
    "<p>Use the time zone where the home is located. We’ve selected this computer’s time zone.</p>",
    "Add home",
    async (f) => {
      const next = structuredClone(active());
      home(next, f.name.trim(), f.zone.trim());
      await save(next);
      property = f.name.trim();
      if(!firstRepair(next)) info("Home added");
      view = "today";
    },
  );
}

// Only a server connection persists credentials. The portable file imports once.
async function hospitableHomes(token) {
  if (local) return fetchHospitable(token);
  try {
    const list = token ? await call("/hospitable/token", "PUT", { token }) : await get("/hospitable/properties");
    guestData.connected = true;
    return list;
  } catch (err) {
    if (err.status === 401) err.token = true;
    throw err;
  }
}

function tokenStep(message = "") {
  modal(
    local ? "Import from Hospitable" : "Connect Hospitable",
    (local ? "<p>This file uses the token once to load homes from Hospitable. The board won’t save it. You’ll need it again for your next import.</p>" : "") +
    (appInfo?.hosted ? "<p>This hosted board stores your token on the server. Everyone in this workspace can see linked stays and guest reports.</p>" : "") +
    '<p>Choose the homes you want to add. You can close this window and add a home by hand instead.</p><label>Personal access token<input name="token" type="password" required autocomplete="off"></label>' +
      '<p><a href="https://my.hospitable.com/apps/api-access" target="_blank" rel="noopener">Hospitable</a> → Apps → API access → Add new</p>',
    local ? "Load homes" : "Connect",
    async (f) => {
      const field = dialog.querySelector('input[name="token"]');
      field.value = "";
      const homes = await hospitableHomes(f.token.trim());
      if (!dialog.open || !field.isConnected) return false;
      pickHomes(homes);
      return false;
    },
  );
  const field = dialog.querySelector('input[name="token"]');
  dialog.addEventListener("close", () => { field.value = ""; }, {once:true});
  $(".error").textContent = message;
}

async function connectHospitable() {
  if (restored) return info("Leave the backup preview first.");
  if (sampleMode) {
    sampleMode = false;
    property = "";
    render();
  }
  if (!connected()) return tokenStep();
  modal("Hospitable", "<p>Loading homes…</p>", "", null);
  try {
    pickHomes(await hospitableHomes());
  } catch (err) {
    tokenStep(err.message);
  }
}

function pickHomes(list) {
  const db = active();
  const taken = new Set(db.homes.map((h) => h.name.toLowerCase()));
  const rows = list.map((p) => {
    const linked = db.homes.find((h) => h.hospitable === p.id);
    let name = (p.name || p.public_name || "Home").trim().slice(0, 80).trim();
    const existing = !linked && db.homes.find((h) => !h.hospitable && h.name.toLowerCase() === name.toLowerCase());
    if (!linked && !existing)
      for (let i = 2; taken.has(name.toLowerCase()); i++) name = name.slice(0, 74) + " (" + i + ")";
    if (!linked) taken.add(name.toLowerCase());
    return {
      p,
      linked,
      existing,
      name: linked?.name || existing?.name || name,
      zone: zoneFor(p.timezone, p.address || {}, Date.now(), browserZone),
      photo: typeof p.picture === "string" && p.picture.startsWith("https://") ? p.picture : undefined,
    };
  });
  modal(
    "Choose homes",
    '<p class="sub">' +
      list.length +
      (list.length === 1 ? " home" : " homes") +
      ' in Hospitable</p><div class="hlist">' +
      rows
        .map(
          (x, i) =>
            '<label><input type="checkbox" name="h' +
            i +
            '"' +
            (x.linked ? " checked disabled" : x.p.listed === false ? "" : " checked") +
            ">" +
            (x.photo ? '<img alt="" src="' + esc(x.photo) + '">' : "") +
            "<span><b>" +
            esc(x.name) +
            "</b><small>" +
            esc([x.p.address?.city, x.p.address?.state].filter(Boolean).join(", ")) +
            " · " +
            esc(x.zone) +
            (x.linked ? " · Added" : x.existing ? " · Links to your home" : "") +
            "</small></span></label>",
        )
        .join("") +
      "</div>",
    "Add homes",
    async (f) => {
      const next = structuredClone(active());
      let added = 0;
      rows.forEach((x, i) => {
        if (x.linked) {
          const h = next.homes.find((y) => y.hospitable === x.p.id);
          if (x.photo) h.photo = x.photo;
          return;
        }
        if (!f["h" + i]) return;
        if (x.existing) {
          const h = next.homes.find((y) => y.name === x.existing.name);
          h.hospitable = x.p.id;
          if (x.photo) h.photo = x.photo;
        } else home(next, x.name, x.zone, { hospitable: x.p.id, photo: x.photo });
        added++;
      });
      await save(next);
      info(added ? added + (added === 1 ? " home added" : " homes added") : "Homes up to date");
      view = "today";
      if (!local)
        call("/sync")
          .then(() => Promise.all([loadGuest(), loadHealth()]))
          .then(() => !dialog.open && render())
          .catch(() => {});
    },
  );
}

async function choosePhoto() {
  const h = current();
  modal("Choose a photo", "<p>Loading listing photos…</p>", "", null);
  let list;
  try {
    list = await get("/photos/" + encodeURIComponent(h.hospitable));
  } catch (err) {
    $(".error").textContent = err.message;
    return;
  }
  modal(
    "Choose a photo",
    "<p>" +
      esc(h.name) +
      ' · your listing photos from Hospitable</p><div class="photos">' +
      list
        .slice(0, 60)
        .map(
          (x, i) =>
            '<label><input type="radio" name="photo" value="' +
            esc(x.url) +
            '"' +
            (x.url === h.photo || (!h.photo && i === 0) ? " checked" : "") +
            '><img alt="' +
            esc(x.caption) +
            '" src="' +
            esc(x.thumb) +
            '" loading="lazy"></label>',
        )
        .join("") +
      "</div>",
    "Use this photo",
    async (f) => {
      if (!f.photo) throw Error("Choose a photo.");
      const next = structuredClone(active());
      next.homes.find((x) => x.name === h.name).photo = f.photo;
      await save(next);
      info("Photo updated");
    },
  );
}
async function afterServerChange() {
  await refresh();
  await loadGuest();
}
function addSignal(id) {
  const x = signalsFor().find((y) => y.id === id);
  if (!x) return;
  modal(
    "Add to board",
    "<p><b>" +
      esc(x.home) +
      "</b>" +
      (x.stay ? " · " + esc(stayText(x.stay)) : "") +
      '</p><p class="quote">“' +
      esc(x.excerpt) +
      "”</p>" +
      '<label>What’s wrong?<input name="title" required maxlength="200" list="known" autocomplete="off" value="' +
      esc(x.topic) +
      '"></label><datalist id="known">' +
      options(board(active(), x.home).filter((r) => r.state !== "resolved").map((r) => r.item), "") +
      "</datalist>" +
      '<div class="two">' +
      causeSelect("cause", suggestCategory(active(), x.home, x.topic) || causes[0]) +
      input("owner", "Owner", "", "text", false) +
      "</div>" +
      select("severity","Priority",Object.entries(priorities),"normal") + intakeHelp("signal"),
    "Add to board",
    async (f) => {
      await call("/signals/" + encodeURIComponent(id), "POST", {
        action: "add",
        title: f.title.trim(),
        cause: f.cause,
        owner: f.owner.trim(),
        severity: f.severity,
      });
      await afterServerChange();
      info("Added to the board");
    },
  );
  wireHints($("#content"));
}
function dismissSignal(id) {
  const x = signalsFor().find((y) => y.id === id);
  if (!x) return;
  modal(
    "Not an issue",
    "<p><b>" +
      esc(x.topic) +
      "</b> · " +
      esc(x.home) +
      '</p><label>Reason for dismissing<input required name="reason" maxlength="300" placeholder="Just a question, already answered"></label>',
    "Dismiss",
    async (f) => {
      if (!f.reason.trim()) throw Error("Add a reason for the next review.");
      await call("/signals/" + encodeURIComponent(id), "POST", { action: "dismiss", reason: f.reason.trim() });
      await loadGuest();
      info("Dismissed");
    },
  );
}

function changeRule(value) {
  modal(
    "Recheck timing",
    panel(property, rule() + " → " + value + " minutes for new reports. Existing checks stay put."),
    "Apply",
    async () => {
      const next = structuredClone(active());
      setRule(next, property, value);
      await save(next);
      info("Recheck timing updated");
    },
  );
}

function toggle(home, item) {
  const k = cardKey(home, item);
  if (!expanded.delete(k)) expanded.add(k);
  render();
  const t = [...document.querySelectorAll(".ktitle")].find((x) => x.dataset.home === home && x.dataset.item === item);
  t?.focus();
}
function toSection(name) {
  section = name;
  go("settings");
  if (name === "health" || name === "ai") loadHealth().then(() => view === "settings" && render());
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-a]");
  if (!b) {
    // Anywhere else on a card opens or closes its details.
    const card = e.target.closest(".kcard");
    if (card && !e.target.closest("a,select,input,textarea,label,summary")) toggle(card.dataset.home, card.dataset.item);
    return;
  }
  const a = b.dataset.a;
  if(a==="teamRefresh")return act(()=>updateTeam());
  if(a==="teamInvite")return invitePerson();
  if(a==="teamRemove")return removePerson(b.dataset.id);
  if(a==="teamCopy")return copyPrivate($("#privateInvite"),$("#copyInviteStatus"));
  if(a==="updates" && canUpdate()) return toSection("updates");
  if(a==="checkUpdates") return checkForUpdates();
  if(a==="updateBackup" && canUpdate()) return downloadBoard("issues-before-update");
  if(a==="addVersion"){
    const source=appInfo.model.models.find(m=>m.id===b.dataset.id);
    if(source) configureModel(source);
    return;
  }
  if(a==="findModels") return findModels(b);
  if(a==="subscriptions") return subscriptions();
  if(a==="planModel") return choosePlanModel();
  if(a==="planOut") return planSignOut();
  if(a==="appGuide"){
    dialog.close();
    const guide=$(".aiapps");
    if(guide){guide.open=true;guide.scrollIntoView();guide.querySelector("summary").focus({preventScroll:true});}
    return;
  }
  if(a==="modelLocal") return configureModel(null,"ollama");
  if(a==="modelSetup") return configureModel();
  if(a==="modelDisconnect") return disconnectModel(b.dataset.id);
  if(a==="modelRoutes") return editModelRoutes();
  if(a==="askModel") return reviewFacts(b.dataset.task);
  if(a==="askFacts") return askFacts(b);
  if(a==="suggestText") return suggestText(b);
  if (a === "logout") {
    call("/logout").finally(()=>{ sessionStorage.removeItem(sessionKey); location.reload(); });
    return;
  }
  if (a==="reviewSend" && !restored && !sampleMode) return act(()=>reviewMessage(selected().home,b.dataset.id));
  if (a==="channelNew") return editMessaging("addChannel");
  if (a==="routeNew") return editMessaging("addRoute");
  if (a==="removeRecipient") return editMessaging("removeRoute",Number(b.dataset.index));
  if (a==="removeChannel") return editMessaging(a,Number(b.dataset.index));
  if (a==="followUp") {
    const entry=dispatches.find(x=>x.home===b.dataset.home && x.id===b.dataset.id);
    if (!entry || !needsReview(entry)) return;
    return modal("Record follow-up",
      "<p>"+esc(entry.home+" · "+entry.issue+" · "+entry.channel+" · "+entry.status)+"</p>"+
      '<label>How did you handle this message?<textarea required name="note" maxlength="500" rows="3"></textarea></label>'+
      "<p>This clears the alert on Today. The original status stays in the history. No message will be sent.</p>",
      "Save follow-up",async f=>{
        await call("/delivery-follow-up","POST",{home:entry.home,id:entry.id,status:entry.status,note:f.note});
        await loadDelivery();
        info("Follow-up recorded");
      });
  }
  if (a==="checkReceipt") return act(async()=>{
    await call("/delivery-status","POST",{home:b.dataset.home,id:b.dataset.id});
    await loadDelivery();
  });
  if (["today", "board", "guide", "settings"].includes(a)) {
    if (a === "board" && view !== "detail") tab = "active";
    section = "";
    go(a);
    if (a === "settings") loadHealth().then((changed) => changed && view === "settings" && !dialog.open && render());
  }
  if ((a === "ai" || a === "health") && managesBoard()) toSection(a);
  if (a === "section") toSection(b.dataset.section);
  if (a === "guests") {
    replyFilter="";
    q = fHome = fOwner = fCat = fFrom = fTo = fWork = "";
    tab = "active";
    quick = "all";
    go("board");
    $("#guest")?.scrollIntoView();
  }
  if (a === "expand") toggle(b.dataset.home, b.dataset.item);
  if (a === "setState") move(b.dataset.home, b.dataset.item, b.dataset.state);
  if (a === "cardNote" || a === "cardResolve") {
    focus = { home: b.dataset.home, item: b.dataset.item };
    record(a === "cardNote" ? "update" : "resolve");
  }
  if (a === "moreSignals") {
    allSignals = !allSignals;
    render();
  }
  if (a === "addSignal") addSignal(b.dataset.id);
  if (a === "dismissSignal") dismissSignal(b.dataset.id);
  if (a === "photo") choosePhoto();
  if (a === "syncNow") {
    info("Checking Hospitable…");
    call("/sync")
      .then((out) => {
        info(out.status === "ok" ? "Up to date" + (out.counts?.new_signals ? " · " + out.counts.new_signals + " new from guests" : "") : out.error || "Sync didn't run");
        return Promise.all([loadGuest(), loadHealth()]);
      })
      .catch((err) => info(err.message))
      .finally(() => !dialog.open && render());
  }
  if (a === "copyHealth")
    navigator.clipboard
      .writeText(healthData?.report || "")
      .then(() => info("Copied. Paste it into your AI and ask what to fix."))
      .catch(() => info("Couldn't copy. Select the text and copy it."));
  if (a === "switch") {
    replyFilter="";
    listMode = false;
    if (restored) restored = null;
    else sampleMode = !sampleMode;
    property = "";
    fHome = fOwner = fCat = q = fFrom = fTo = fWork = fOutcome = learningHome = "";
    quick="all"; focus=null; expanded.clear();
    go("today");

  }
  if (a === "house") {
    fHome = b.dataset.home;
    q = fOwner = fCat = fFrom = fTo = fWork = fOutcome = "";
    tab = "active";
    quick = "all";
    go("board");
  }
  if (a === "tile") {
    tab = b.dataset.tab;
    q = fHome = fOwner = fCat = fFrom = fTo = learningHome = "";
    quick = b.dataset.quick;
    fWork = "";
    fOutcome = tab === "resolved" ? "resolved" : "";
    render();
  }
  if (a === "tab") {
    tab = b.dataset.tab;
    fOutcome = "";
    quick = "all";
    render();
  }
  if (a === "filters") {
    filtersOpen = !filtersOpen;
    render();
    $('[data-a="filters"]').focus({preventScroll:true});
  }
  if (a === "removeFilter") {
    const key = b.dataset.key;
    if (key === "dates") { fFrom = fTo = ""; render(); }
    else {
      const control = document.getElementById(key);
      control.value = "";
      control.dispatchEvent(new Event("change"));
    }
  }
  if (a === "jump") {
    const target = document.getElementById(b.dataset.id);
    target.focus({preventScroll:true});
    target.scrollIntoView({block:"start"});
  }
  if (a === "archive") {
    fWork = fOutcome = fFrom = fTo = fOwner = fCat = fHome = "";
    quick = "all";
    tab = "resolved";
    render();
  }
  if (a==="choose" || a==="cancelGroup") {
    choosing = a==="choose";
    picked.clear();
    render();
  }
  if (a==="pick") {
    const key = cardKey(b.dataset.home,b.dataset.item);
    if (b.checked && picked.size>=50) { b.checked=false; return info("Select up to 50 issues."); }
    if (b.checked) picked.add(key); else picked.delete(key);
    $("#countPicked").textContent = picked.size+" selected";
    $('[data-a="reviewGroup"]').disabled = !picked.size;
  }
  if (a==="reviewGroup") reviewGroup();
  if (a === "layout") { listMode = !listMode; render(); }
  if (a === "urgent" || a === "overdue") {
    q = fHome = fOwner = fCat = fFrom = fTo = "";
    fWork = fWork === a ? "" : a;
    quick = "all";
    render();
  }
  if (a === "dates") {
    modal("Filter by date", select("when","Date to use",[["opened","Reported"],["changed","Last update"],["due","Check due"],["closed","Closed"]],fWhen) +
      '<div class="two">'+input("from","From",fFrom,"date",false)+input("to","Through",fTo,"date",false)+"</div><p>Includes both dates in each home’s time zone.</p>", "Apply dates", f=>{
        if (f.from && f.to && f.from > f.to) throw Error("Start with the earlier date.");
        fFrom = f.from; fTo = f.to; fWhen = f.when;
      });
  }
  if (a === "clear") {
    replyFilter="";
    q = fHome = fOwner = fCat = fFrom = fTo = fWork = fOutcome = "";
    quick = "all";
    render();
  }
  if (a === "detail" || a === "reviewFlag") {
    focus = { home: b.dataset.home, item: b.dataset.item };
    go("detail");
    if (!local && !sampleMode && !restored) {
      const target=focus;
      const highlight=()=>{
        const row=Array.from(document.querySelectorAll(".ledger .receipt")).find(el=>el.dataset.receipt===b.dataset.receipt);
        if (row) { row.focus({preventScroll:true}); row.scrollIntoView({block:"nearest"}); }
      };
      if (b.dataset.receipt) highlight();
      loadDelivery().then(changed=>{
        if(changed && view==="detail" && target===focus && !dialog.open){
          render();
          if(b.dataset.receipt) highlight();
        }
      }).catch(()=>{});
    }
  }
  if (a === "move") {
    const name = b.dataset.home,
      item = b.dataset.item;
    focus = { home: name, item };
    const r = board(active(), name).find((x) => x.item === item);
    modal(
      "Move " + item,
      '<div class="choice">' +
        ["new", "working", "waiting"]
          .filter((s) => s !== r.state)
          .map((s) => btn("moveTo", esc(stage(s)), "pill", { state: s }))
          .join("") +
        btn("resolve", "Resolve…") +
        "</div>",
      "",
      null,
    );
  }
  if (a === "moveTo") {
    dialog.close();
    move(focus.home, focus.item, b.dataset.state);
  }
  if (a === "hold" || a === "progress") {
    const r = selected(), kind = a === "progress" ? "progress" : r.hold ? "release" : "hold";
    const config=appInfo?.model;
    modal(kind === "progress" ? "Draft update" : r.hold ? "Release hold" : "Hold for review",
      (kind === "progress"
        ? select("audience","For",["guest","owner","vendor"],"guest") + "<p>Saving a draft sends nothing. Keep private details and access codes out of drafts and backups.</p>"
        : "<p>A review hold pauses AI changes to this issue. You can still work on it.</p>") +
      '<label>'+(kind === "progress" ? "Message" : "Reason")+'<textarea name="note" required maxlength="5000"></textarea></label>'+(kind==="progress"?'<div id="writingTools">'+writingHelp(r,"guest",config)+'</div>':""),
      kind === "progress" ? "Save draft" : r.hold ? "Resume" : "Pause AI edits",
      async f => commit(r.home,[{kind,item:r.item,note:f.note.trim(),...(f.audience && {audience:f.audience})}],"Saved"));
    if(kind==="progress") $('#content [name="audience"]').onchange=e=>{
      $("#writingTools").innerHTML=writingHelp(r,e.target.value,config);
    };
  }
  if (["copyDraft","receipt","withdraw"].includes(a)) {
    const r = selected(), d = r.drafts.find(x=>x.id===b.dataset.id);
    if (!d) return;
    if (a === "copyDraft") navigator.clipboard.writeText(d.note).then(()=>info("Copied")).catch(()=>info("Select the message and copy it."));
    else modal(a === "withdraw" ? "Withdraw draft" : "Record delivery",
      "<p>For "+esc(d.audience)+" · "+esc(d.note)+"</p>" +
      (a === "withdraw" ? "" : input("receipt","Where did you send it?")),
      a === "withdraw" ? "Withdraw" : "Mark sent", async f =>
        commit(r.home,[{kind:"receipt",item:r.item,draftId:d.id,note:a==="withdraw" ? "Draft withdrawn" : "Sent to "+d.audience+" · "+f.receipt.trim()}],"Recorded"));
  }
  if (a === "dismissError") $("#failure").hidden=true;
  if (a === "setupFile") setupFile();
  if (a === "workflow") editProfile();
  if (a === "exportProfile") download("workflow.json",JSON.stringify(prefs(),null,2));
  if (a === "defaultProfile") editProfile(defaults());
  if (a === "soloProfile" || a === "teamProfile") {
    const solo = a === "soloProfile";
    const p = {...prefs(),brand:$("[name=brand]").value,accent:$("[name=accent]").value,
      ai:solo ? false : $("[name=ai]").checked,
      stages:solo ? ["To do","Doing","Waiting"] : ["Inbox","In progress","Waiting"],
      waits:solo ? ["Guest","Parts"] : ["Vendor","Guest","Owner","Parts"],
      categories:solo ? [{name:"Maintenance"},{name:"Supplies"},{name:"Guest question"}] :
        [{name:"Maintenance",owner:"Facilities",minutes:30},{name:"Housekeeping",owner:"Turnover",minutes:20},{name:"Guest service",owner:"Front desk",minutes:10}]};
    editProfile(p);
  }
  if (a === "addRoute") {
    $("#routes").insertAdjacentHTML("beforeend",categoryRow());
    $("#routes").lastElementChild.querySelector("input").focus();
  }
  if (a === "removeRoute") b.closest(".route").remove();
  if (a === "triage") triage(b.dataset.home,b.dataset.item);
  if (a === "cardFollow") {
    focus = {home:b.dataset.home,item:b.dataset.item};
    record("follow");
  }
  if (a === "accept") act(()=>commit(b.dataset.home,[{kind:"handoff",item:b.dataset.item,note:"Handoff recorded for "+b.dataset.owner}],"Handoff accepted"));
  if (a === "capture") capture();
  if (a === "again") capture(true);
  if (["follow", "update", "resolve"].includes(a)) record(a);
  if (a === "confirm") {
    const r = selected();
    if (r.drafts.length) return record("resolve");
    act(() =>
      commit(r.home, [{ kind: "closed", item: r.item, note: r.flag.note, flagConfirmed: true }], "Resolved"),
    );
  }
  if (a === "reject") {
    const r = selected();
    modal(
      "Still open",
      '<label>What’s still wrong?<textarea name="note" maxlength="5000"></textarea></label>',
      "Keep open",
      async (f) =>
        commit(r.home, [{ kind: "reject", item: r.item, note: f.note.trim() || "Still open" }], "Kept open"),
    );
  }
  if (a === "setup") {
    sampleMode = false;
    property = "";
    render();
    addHome();
  }
  if (a === "home") {
    if(restored) return info("Leave the backup preview to add a home.");
    if(sampleMode) { sampleMode=false;property="";render(); }
    addHome();
  }
  if (a === "hospitable") connectHospitable();
  if (a === "disconnect" && !local) return modal("Disconnect Hospitable?",
    "<p>Guest checks will stop. Your existing issues and homes stay on the board.</p>","Disconnect",async()=>{
    await call("/hospitable/token","DELETE");
    localStorage.removeItem(tokenKey);
    guestData.connected=false;
    info("Hospitable disconnected");
  });
  if (a === "copy")
    navigator.clipboard
      .writeText($("#" + b.dataset.target).textContent)
      .then(() => info("Copied"))
      .catch(() => info("Select the text and copy it"));
  if (a === "priorityRule")
    modal(
      "Urgent issue rule",
      '<label>Issue title<input name="priorityItem" maxlength="100" placeholder="Water leak" value="' +
        esc(current().priorityItem || "") +
        '"></label>',
      "Save",
      async (f) => {
        const next = structuredClone(active()),
          h = next.homes.find((x) => x.name === property);
        h.priorityItem = f.priorityItem.trim() || undefined;
        await save(next);
        info("Rule saved");
      },
    );
  if (a === "rule")
    modal("Recheck timing", input("minutes", "Minutes from report", rule(), "number"), "Preview", (f) => {
      const n = Number(f.minutes);
      setRule(structuredClone(active()), property, n);
      changeRule(n);
      return false;
    });
  if (a === "undo") changeRule(current().rules.at(-2));
  if (a === "import") importFile();
  if (a === "template")
    download(
      "reports.csv",
      fields.join(",") +
        "\n" +
        [
          "repair-1,closed,2026-05-10T09:40:00-05:00,Hot water,Technician verified water temperature,complete",
          "report-2,report,2026-05-10T10:12:00-05:00,Hot water,The shower is cold again,complete",
        ]
          .map((x) => '"' + property.replaceAll('"', '""') + '",' + x)
          .join("\n"),
    );
  if (a === "backup") backups();
  if (a === "export")
    downloadBoard(active().sample ? "sample" : restored ? "preview" : "issues");
  if (a === "adopt" && restored && !restored.sample)
    modal("Restore homes", "<p>Add the backup's homes alongside yours. Matching names are blocked. Existing workflows take precedence. If either board has AI off, it stays off for the merged board.</p>", "Restore", async () => {
      const next = mergeBackup(live, restored);
      const preview = restored,
        wasSample = sampleMode;
      restored = null;
      sampleMode = false;
      try {
        await save(next,true);
        view = "today";
        info("Backup restored");
      } catch (err) {
        restored = preview;
        sampleMode = wasSample;
        throw err;
      }
    });
});
if(account()?.role==="admin")await updateTeam().catch(()=>{});
if (!local) await loadDelivery().catch(()=>{});
if (local && location.hash === "#practice") history.replaceState(null, "", location.href.split("#")[0]);
if (location.hash === "#guide") view = "guide";
render();
$("header").hidden = $("footer").hidden = false;
scheduledCheck();
if(local && location.hash.startsWith("#setup-")){
  const plan=location.hash.slice(7), profiles=starterProfiles();
  history.replaceState(null,"",location.href.split("#")[0]);
  if(Object.hasOwn(profiles,plan)){
    const profile=profiles[plan];
    if(live.profile) profile.brand=live.profile.brand;
    reviewSetup(profile);
  }
}
if(!local && managesBoard() && (location.hash==="#ai" || (appInfo.model?.plan && location.hash.startsWith("#plan-")))){
  const hash=location.hash;
  history.replaceState(null,"",location.pathname);
  if(hash==="#ai") toSection("ai");
  else openPlan(hash.slice(6));
}
document.addEventListener("visibilitychange",scheduledCheck);
setInterval(scheduledCheck,60*60*1000);
setInterval(async () => {
  if (dialog.open || dragging) {
    if(account()) await request("/info").catch(()=>{});
    return;
  }
  const [board_, guest_, health_, sent_] = await Promise.all([
    refresh(),
    loadGuest(),
    view === "settings" ? loadHealth() : false,
    !local && ["today","detail","settings"].includes(view) ? loadDelivery().catch(()=>false) : false,
  ]);
  if (dialog.open || dragging) return;
  if (board_ || guest_ || health_ || sent_) render();
  else if (view === "today" && !sampleMode && !restored && live.homes.length) render();
}, 5000);
