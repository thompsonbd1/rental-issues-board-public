export const fields = [
  "property",
  "id",
  "kind",
  "time",
  "item",
  "note",
  "coverage",
];
export const causes = [
  "Uncategorized",
  "Communication",
  "Guidebook overlooked",
  "Preventable",
  "Unpreventable",
  "Guest caused",
  "False alarm",
];
const legacyCauses = {
  Unclassified: "Uncategorized",
  "Guest-caused": "Guest caused",
};
// What each category means, so people and the AI sort issues the same way.
export const causeHints = {
  Uncategorized: "Not sorted yet. Pick a category so the board and your AI can learn.",
  Communication: "We never told the guest ahead of time. It's missing from the guidebook or our messages. The fix is on our side.",
  "Guidebook overlooked": "We had already told the guest and they asked anyway. Had we told them? Yes means this one, no means Communication.",
  Preventable: "We or a vendor could have caught it before the stay: a cleaning miss, a known defect, overdue maintenance.",
  Unpreventable: "Outside our control with no warning: sudden equipment failure, weather, a utility outage, neighbors.",
  "Guest caused": "The guest caused it through damage, misuse or user error. Consider a damage claim.",
  "False alarm": "Nothing was actually wrong.",
};
export const stayKeys = ["id", "code", "arrival", "departure", "thread", "platform"]; // no guest names: see guest.mjs context()
export const states = ["new", "working", "waiting"];
export const stateLabels = {
  new: "Needs action",
  working: "In progress",
  waiting: "Waiting",
  resolved: "Resolved",
};
export const aiOutcomes = [
  "AI solved it",
  "AI helped",
  "AI missed it",
  "No AI involved",
];
export const kinds = [
  "report",
  "investigating",
  "waiting",
  "closed",
  "correction",
  "follow-up",
  "handoff", "link",
  "hold", "release", "progress", "receipt",
  "status",
  "assign",
  "priority",
  "category",
  "flag",
  "reject",
];
export const blank = () => ({ version: 1, homes: [], events: [] });
const required = (x) => typeof x === "string" && x.trim() && x.length < 5001;
function check(x, m) {
  if (!x) throw Error(m);
}
// Keep identical external references separate when a backup contains several homes.
export const guestRef = (home, id) => JSON.stringify([home, id]);

export function home(db, name, zone, link = {}) {
  check(
    required(name) &&
      name.trim() === name &&
      name.length <= 80 &&
      !db.homes.some((h) => h.name.toLowerCase() === name.toLowerCase()),
    "Use a unique home name, up to 80 characters.",
  );
  check(required(zone), "Choose a time zone.");
  new Intl.DateTimeFormat("en", { timeZone: zone });
  const h = { name, zone, rules: [30] };
  if (link.hospitable !== undefined) {
    check(
      required(link.hospitable) && link.hospitable.length < 100,
      "Invalid Hospitable link.",
    );
    check(
      !db.homes.some((x) => x.hospitable === link.hospitable),
      "That Hospitable home is already added.",
    );
    h.hospitable = link.hospitable;
  }
  if (link.photo !== undefined) {
    check(
      required(link.photo) && /^https:\/\//.test(link.photo),
      "Invalid photo.",
    );
    h.photo = link.photo;
  }
  db.homes.push(h);
}
export function setRule(db, name, value) {
  check(
    Number.isInteger(value) && value >= 1 && value <= 10080,
    "Choose 1 minute to 7 days.",
  );
  db.homes.find((h) => h.name === name).rules.push(value);
}
export const priorities = { low: "Low", normal: "Normal", high: "Urgent", critical: "Critical" };
export const outcomes = { resolved: "Resolved", unconfirmed: "Closed, unconfirmed", dismissed: "Not an issue" };
export const defaults = () => ({
  brand: "Issues Board", accent: "#b91c46", ai: true,
  stages: states.map(s => stateLabels[s]), waits: ["Vendor", "Guest"],
  categories: causes.slice(1).map(name => ({ name, hint: causeHints[name] })),
});
// The offline starter and the board share the same preset definitions.
export function starterProfiles(){
  const teams={solo:["Me","Me","Me"],partner:["Host","Co-host","Co-host"],team:["Maintenance","Housekeeping","Front desk"]};
  return Object.fromEntries(Object.entries(teams).map(([plan,owners])=>[plan,{
    brand:"My rentals",accent:"#b91c46",ai:false,
    stages:["New","In progress","Waiting"],waits:["Vendor","Guest","Parts"],
    categories:["Maintenance","Turnover","Guest question"].map((name,i)=>({name,owner:owners[i],minutes:[30,20,10][i]})),
  }]));
}
export const profileOf = db => db.profile ?? defaults();
export const categoriesOf = db => [causes[0], ...profileOf(db).categories.map(c => c.name)];
export const labelsOf = db => Object.fromEntries(states.map((s,i) => [s, profileOf(db).stages[i]]));
const short = (s, n = 60) => required(s) && s === s.trim() && s.length <= n && !/[\r\n]/.test(s);
export function validateProfile(p) {
  check(p && short(p.brand) && typeof p.accent === "string" && /^#[0-9a-f]{6}$/i.test(p.accent) && typeof p.ai === "boolean", "Choose a board name, accent color and AI preference.");
  const distinct = list => new Set(list.map(s => s.toLowerCase())).size === list.length;
  check(Array.isArray(p.stages) && p.stages.length === 3 && p.stages.every(s => short(s,32)) && distinct(p.stages), "Give the three columns different names, up to 32 characters.");
  check(Array.isArray(p.waits) && p.waits.length <= 24 && p.waits.every(s => short(s,40) && !s.includes(",")) && distinct(p.waits), "Use up to 24 different waiting reasons.");
  check(Array.isArray(p.categories) && p.categories.length <= 80, "Use up to 80 categories.");
  const categories = p.categories.map(c => {
    check(c && short(c.name) && !Object.hasOwn(legacyCauses,c.name), "Use a category name up to 60 characters. Avoid legacy names.");
    check(c.hint === undefined || (typeof c.hint === "string" && c.hint.length <= 500), "Keep category guidance under 501 characters.");
    check(c.owner === undefined || short(c.owner,80), "Use an owner up to 80 characters.");
    check(c.minutes === undefined || (Number.isInteger(c.minutes) && c.minutes >= 1 && c.minutes <= 10080), "Choose 1 to 10080 minutes.");
    return { name:c.name, hint:c.hint || "", ...(c.owner && {owner:c.owner}), ...(c.minutes && {minutes:c.minutes}) };
  });
  check(distinct([causes[0], ...categories.map(c => c.name)]), "Use different category names. Uncategorized is always available.");
  return {brand:p.brand,accent:p.accent,ai:p.ai,stages:p.stages,waits:p.waits,categories};
}
const rank = s => Object.keys(priorities).indexOf(s);
function verify(e, profile, restore) {
  check(
    fields.every((k) => required(e[k])) && required(e.source),
    "Include a home, reference, event, time, incident key, evidence and coverage.",
  );
  check(
    kinds.includes(e.kind) && ["complete", "unknown"].includes(e.coverage),
    "Unknown event type or coverage.",
  );
  check(
    /^\d{4}-\d\d-\d\dT([01]\d|2[0-3]):[0-5]\d(:[0-5]\d(\.\d{1,3})?)?(Z|[+-]\d\d:\d\d)$/.test(
      e.time,
    ) &&
      Number.isFinite(Date.parse(e.time)) &&
      new Date(e.time.slice(0, 10))
        .toISOString()
        .startsWith(e.time.slice(0, 10)),
    "Use a real ISO time with Z or a UTC offset.",
  );
  check(
    e.item.trim() === e.item && e.id.trim() === e.id,
    "Trim the incident key and event ID.",
  );
  if (Object.hasOwn(legacyCauses,e.cause)) e.cause = legacyCauses[e.cause];
  check(e.cause === undefined || (short(e.cause) && (restore || e.cause === causes[0] || profile.categories.some(c => c.name === e.cause))), "Unknown category. Check Settings → Workflow.");
  if (e.kind === "progress") check(["guest","owner","vendor"].includes(e.audience), "Choose who needs the update.");
  if (e.kind === "link")
    check(required(e.peerHome) && required(e.peerItem) && required(e.relation) && Object.hasOwn(relations,e.relation) &&
      (e.peerHome!==e.property || e.peerItem!==e.item),"Choose a different issue and a relationship.");
  if (e.kind === "receipt") check(required(e.draftId), "Choose a draft.");
  if (e.kind === "priority" || e.severity !== undefined)
    check(["report","priority"].includes(e.kind) && typeof e.severity === "string" && Object.hasOwn(priorities,e.severity), "Choose a valid priority.");
  if (e.waitingFor !== undefined)
    check(e.state === "waiting" && short(e.waitingFor,40) && (restore || profile.waits.includes(e.waitingFor)), "Choose a waiting reason.");
  if (e.outcome !== undefined) check(e.kind === "closed" && typeof e.outcome === "string" && Object.hasOwn(outcomes,e.outcome), "Choose a closure outcome.");
  if (e.method !== undefined) check(e.kind === "closed" && short(e.method,120), "Describe the action in up to 120 characters.");
  if (e.routeOwner !== undefined) check(e.kind === "report" && short(e.routeOwner,80), "Invalid routing owner.");
  if (e.responseMinutes !== undefined) check(e.kind === "report" && Number.isInteger(e.responseMinutes) && e.responseMinutes >= 1 && e.responseMinutes <= 10080, "Invalid response time.");
  for (const k of ["nextTime", "aiOutcome"])
    check(
      e[k] === undefined || (typeof e[k] === "string" && e[k].length < 5001),
      "Invalid " + k + ".",
    );
  check(
    e.aiOutcome === undefined || aiOutcomes.includes(e.aiOutcome),
    "Unknown AI outcome.",
  );
  check(
    e.flagConfirmed === undefined || e.flagConfirmed === true,
    "Invalid confirmation.",
  );
  for (const k of ["by", "signal"])
    check(
      e[k] === undefined || (typeof e[k] === "string" && e[k].length > 0 && e[k].length < 201),
      "Invalid " + k + ".",
    );
  check(
    e.stay === undefined ||
      (e.stay &&
        typeof e.stay === "object" &&
        !Array.isArray(e.stay) &&
        Object.entries(e.stay).every(
          ([k, v]) => stayKeys.includes(k) && typeof v === "string" && v.length < 201,
        ) &&
        (e.stay.thread === undefined || /^https:\/\/my\.hospitable\.com\//.test(e.stay.thread))),
    "Invalid stay.",
  );
  if (e.kind === "status") check(states.includes(e.state), "Choose a column.");
  else check(e.state === undefined, "Only status events set a column.");
  if (e.kind === "assign")
    check(typeof e.owner === "string", "Choose an owner.");
  if (e.kind === "category") check(required(e.cause), "Choose a category.");
  check(e.owner === undefined || typeof e.owner === "string", "Invalid owner.");
  check(
    e.due === undefined ||
      (Number.isSafeInteger(e.due) && Math.abs(e.due) < 8e15),
    "Invalid due time.",
  );
  check(
    e.urgent === undefined || typeof e.urgent === "boolean",
    "Invalid urgency.",
  );
  if (e.kind === "follow-up")
    check(
      required(e.owner) && Number.isFinite(e.due),
      "Choose an owner and time.",
    );
}
export function ingest(db, rows, source, restore = false) {
  const staged = [];
  const profile = profileOf(db);
  const key = (e) => JSON.stringify([e.property, e.id]);
  const index = new Map(db.events.map((e) => [key(e), e]));
  for (const row of rows) {
    const h = db.homes.find((h) => h.name === row.property);
    check(h, "Unknown home. Match each property before importing.");
    const e = {
      ...row,
      source: restore ? row.source : source,
      rule: restore ? row.rule : h.rules.length - 1,
    };
    const previous = index.get(key(e));
    // Replaying a file does not change who imported the row.
    if (previous && !restore && ["CSV","JSON"].includes(source) && previous.source===source && !e.by)
      e.by = previous.by;
    // Older imports kept these exact columns as metadata only. Replaying the
    // same file must not edit its history or reinterpret a legacy owner.
    if (previous && !restore && ["CSV","JSON"].includes(source) && previous.extra) {
      for (const field of ["cause","owner","severity","outcome"]) {
        const column = field === "cause" ? "category" : field;
        if (previous[field] === undefined && e[field] === previous.extra[column]) delete e[field];
      }
    }
    if (!restore && source === "AI") {
      check(!board(db,row.property).find(r => r.item === row.item)?.hold, "On hold for host review.");
    }
    if (!restore) {
      delete e.routeOwner;
      delete e.responseMinutes;
      const route = e.kind === "report" && profile.categories.find(c => c.name === e.cause);
      if (route?.owner) e.routeOwner = route.owner;
      if (route?.minutes) e.responseMinutes = route.minutes;
    }
    verify(e, profile, restore || index.has(key(e)));
    if (
      !restore &&
      e.kind === "report" &&
      h.priorityItem &&
      e.item.toLowerCase() === h.priorityItem.toLowerCase()
    )
      e.priorityMatch = h.priorityItem;
    if (e.priorityMatch !== undefined)
      check(
        required(e.priorityMatch) &&
          e.priorityMatch.toLowerCase() === e.item.toLowerCase(),
        "Invalid priority match.",
      );
    if (e.extra !== undefined)
      check(
        e.extra && typeof e.extra === "object" && !Array.isArray(e.extra),
        "Invalid extra fields.",
      );
    check(
      Number.isInteger(e.rule) && h.rules[e.rule] !== undefined,
      "Missing rule history.",
    );
    if (previous) {
      check(
        !restore &&
          JSON.stringify(previous.extra) === JSON.stringify(e.extra) &&
          [
            ...fields,
            "cause",
            "owner",
            "due",
            "peerHome", "peerItem", "relation", "audience", "draftId", "urgent", "severity", "outcome", "method", "waitingFor",
            "state",
            "nextTime",
            "aiOutcome",
            "flagConfirmed",
            "by",
            "signal",
          ].every(
            (k) => previous[k] === e[k],
          ) &&
          JSON.stringify(previous.stay) === JSON.stringify(e.stay),
        "Conflicting event ID " +
          e.id +
          ". Review the original before importing.",
      );
      continue;
    }
    index.set(key(e), e);
    staged.push(e);
  }
  db.events.push(...staged);
  return staged.length;
}
export function validate(input) {
  check(
    input.version === 1 &&
      Array.isArray(input.homes) &&
      Array.isArray(input.events),
    "Choose a version 1 backup.",
  );
  const db = blank();
  if (input.profile !== undefined) db.profile = validateProfile(input.profile);
  for (const h of input.homes) {
    home(db, h.name, h.zone, { hospitable: h.hospitable, photo: h.photo });
    check(Array.isArray(h.rules) && h.rules[0] === 30, "Invalid rule history.");
    for (const n of h.rules.slice(1)) setRule(db, h.name, n);
    if (h.priorityItem !== undefined) {
      check(required(h.priorityItem), "Invalid priority rule.");
      db.homes.at(-1).priorityItem = h.priorityItem;
    }
    for (const key of ["mapping", "jsonMapping"])
      if (h[key]) {
        check(
          fields.every((k) => required(h[key][k])),
          "Invalid column mapping.",
        );
        db.homes.at(-1)[key] = Object.fromEntries(
          fields.map((k) => [k, h[key][k]]),
        );
      }
  }
  ingest(db, input.events, "", true);
  if (input.sample === true || db.events.some((e) => e.source === "Example"))
    db.sample = true;
  return db;
}
export function mergeBackup(live, backup) {
  const preferred = live.homes.length || live.profile ? live : backup;
  const profile = {...profileOf(preferred), ai:profileOf(live).ai && profileOf(backup).ai};
  return validate({
    version:1, profile,
    homes:[...live.homes,...backup.homes],
    events:[...live.events,...backup.events],
  });
}

export function board(db, name) {
  const h = db.homes.find((x) => x.name === name);
  const groups = new Map();
  // Replay history chronologically, but keep the first received report's deadline within each open period.
  const arrival = new Map(db.events.map((e, i) => [e, i]));
  for (const e of db.events
    .filter((x) => x.property === name)
    .sort(
      (a, b) =>
        Date.parse(a.time) - Date.parse(b.time) ||
        Number(b.kind === "closed") - Number(a.kind === "closed"),
    )) {
    if (!groups.has(e.item)) groups.set(e.item, []);
    groups.get(e.item).push(e);
  }
  return [...groups]
    .map(([item, events]) => {
      let status = "History unknown",
        state = "new",
        due = null,
        owner = "",
        cause = causes[0],
        causeSource = "",
        severity = "normal",
        waitingFor = "",
        closed = false,
        unknown = false,
        report = null,
        anchor = null,
        handoff = false,
        hold = null, drafts = [],
        flag = null,
        opened = null,
        resolution = null,
        stay = null,
        reporter = "";
      for (const e of events) {
        if (e.stay) stay = e.stay;
        if (e.cause) {
          cause = e.cause;
          causeSource = e.source;
        }
        if (e.kind === "report") {
          if (closed) {
            owner = "";
            handoff = false;
            severity = "normal";
            waitingFor = "";
            stay = e.stay || null;
            opened = null;
            resolution = null;
            state = "new";
          }
          if (!opened || closed) {
            owner ||= e.routeOwner || "";
            severity = e.severity || "normal";
          }
          if (e.owner && e.owner !== owner) {
            handoff = false;
            owner = e.owner;
          }
          opened ??= e.time;
          unknown = e.coverage === "unknown";
          status = closed ? "Recheck" : unknown ? "History unknown" : "New";
          if (
            !anchor ||
            (anchor.kind === "report" && arrival.get(e) < arrival.get(anchor))
          ) {
            anchor = e;
            due = Date.parse(e.time) + (e.responseMinutes ?? h.rules[e.rule]) * 60000;
          }
          report = e;
          reporter = e.by || (e.source === "AI" ? "AI" : "");
          if (rank(e.severity) > rank(severity)) severity = e.severity;
          if ((e.urgent || e.priorityMatch) && rank(severity) < rank("high")) severity = "high";
          closed = false;
          flag = null;
        }
        if (e.kind === "closed") {
          status = "Closed";
          state = "resolved";
          closed = true;
          anchor = null;
          due = null;
          waitingFor = "";
          flag = null;
          resolution = e;
          drafts = [];
          hold = null;
        }
        if (e.kind === "waiting" || e.kind === "investigating") {
          status = e.kind === "waiting" ? "Waiting" : "Investigating";
          waitingFor = "";
          state = e.kind === "waiting" ? "waiting" : "working";
          closed = false;
        }
        if (e.kind === "status") {
          state = e.state;
          waitingFor = e.waitingFor || "";
          status = stateLabels[e.state];
          closed = false;
          // Picking up a new report answers it, so its response clock stops.
          if (e.state !== "new" && anchor?.kind === "report") {
            anchor = e;
            due = null;
          }
        }
        if (e.kind === "follow-up") {
          anchor = e;
          due = e.due;
          owner = e.owner;
          handoff = false;
          closed = false;
          status = "Follow-up";
          if (state === "new") state = "working";
        }
        if (e.kind === "hold") hold = e;
        if (e.kind === "release") hold = null;
        if (e.kind === "progress" && !closed) drafts.push(e);
        if (e.kind === "receipt") drafts = drafts.filter(d => d.id !== e.draftId);
        if (e.kind === "priority") severity = e.severity;
        if (e.kind === "assign") {
          if (owner !== e.owner) handoff = false;
          owner = e.owner;
        }
        if (e.kind === "flag" && !closed) flag = e;
        if (e.kind === "reject") flag = null;
        if (e.kind === "handoff") handoff = true;
      }
      return {
        item,
        status,
        state,
        due,
        owner,
        cause,
        causeSource,
        severity, waitingFor,
        urgent: !closed && rank(severity) >= rank("high"),
        unknown,
        report,
        handoff, hold, drafts,
        flag,
        opened,
        resolution,
        stay,
        reporter,
        ai: events.some((e) => e.kind === "report" && e.source === "AI"),
        guest: events.some((e) => e.kind === "report" && (e.source === "Hospitable" || !!e.signal)),
        events,
      };
    })
    .sort(
      (a, b) =>
        rank(b.severity) - rank(a.severity) ||
        Number(b.guest) - Number(a.guest) ||
        Number(!!a.hold) - Number(!!b.hold) ||
        (a.due ?? Infinity) - (b.due ?? Infinity),
    );
}
export function csv(text) {
  const rows = [];
  let row = [],
    value = "",
    quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '"') {
      if (quoted && text[i + 1] === '"') {
        value += '"';
        i++;
      } else quoted = !quoted;
    } else if (!quoted && c === ",") {
      row.push(value);
      value = "";
    } else if (!quoted && c === "\n") {
      row.push(value.trim());
      if (row.some(Boolean)) rows.push(row);
      row = [];
      value = "";
    } else value += c;
  }
  check(!quoted, "Unclosed CSV quote.");
  if (value || row.length) rows.push([...row, value.trim()]);
  check(rows.length >= 2, "Include a header and at least one row.");
  return rows;
}

export function attention(db, includeClosed = false) {
  return db.homes
    .flatMap((h) =>
      board(db, h.name)
        .filter((r) => includeClosed || r.status !== "Closed")
        .map((r) => ({ ...r, home: h.name, zone: h.zone })),
    )
    .sort(
      (a, b) =>
        Number(a.status === "Closed") - Number(b.status === "Closed") ||
        rank(b.severity) - rank(a.severity) ||
        Number(b.guest) - Number(a.guest) ||
        Number(!!a.hold) - Number(!!b.hold) ||
        (a.due ?? Infinity) - (b.due ?? Infinity),
    );
}

// Decisions a host made that a connected AI should reuse next time.
export function learnings(db) {
  const out = [];
  for (const h of db.homes)
    for (const r of board(db, h.name)) {
      let aiCause = null;
      const add = (type, e, text, more = {}) =>
        out.push({
          type,
          home: h.name,
          item: r.item,
          time: e.time,
          text,
          ...more,
        });
      for (const e of r.events) {
        if (e.cause && e.source === "AI") aiCause = e.cause;
        else if (e.cause && aiCause) {
          if (e.cause !== aiCause)
            add(
              "Category corrected",
              e,
              "AI chose " + aiCause + ". Host chose " + e.cause + ".",
              { cause: e.cause },
            );
          aiCause = null;
        }
        if (e.kind === "reject") add("Still open", e, e.note);
        if (
          e.kind === "closed" &&
          (e.nextTime || e.aiOutcome || e.flagConfirmed)
        )
          add(
            e.outcome && e.outcome !== "resolved" ? outcomes[e.outcome] :
              e.flagConfirmed ? "AI close confirmed" : "How it was fixed",
            e,
            e.note,
            { nextTime: e.nextTime, aiOutcome: e.aiOutcome },
          );
      }
    }
  return out.sort((a, b) => Date.parse(b.time) - Date.parse(a.time));
}

// The latest category a person chose for this issue title, preferring the same home.
export function suggestCategory(db, name, item) {
  const key = item.trim().toLowerCase();
  let best = null;
  const activeCategories = categoriesOf(db);
  for (const e of db.events)
    if (
      e.cause &&
      e.cause !== causes[0] && activeCategories.includes(e.cause) &&
      e.source !== "AI" &&
      e.item.toLowerCase() === key
    ) {
      const rank = [Number(e.property === name), Date.parse(e.time)];
      if (
        !best ||
        rank[0] > best.rank[0] ||
        (rank[0] === best.rank[0] && rank[1] > best.rank[1])
      )
        best = { cause: e.cause, rank };
    }
  return best?.cause || null;
}

const usZones = [
  "America/New_York",
  "America/Chicago",
  "America/Denver",
  "America/Phoenix",
  "America/Los_Angeles",
  "America/Anchorage",
  "Pacific/Honolulu",
];
const stateZone = {};
for (const [zone, list] of [
  [0, "CT DE DC FL GA IN KY ME MD MA MI NH NJ NY NC OH PA RI SC VT VA WV"],
  [1, "AL AR IL IA KS LA MN MS MO NE ND OK SD TN TX WI"],
  [2, "CO ID MT NM UT WY"],
  [3, "AZ"],
  [4, "CA NV OR WA"],
  [5, "AK"],
  [6, "HI"],
])
  for (const s of list.split(" ")) stateZone[s] = usZones[zone];
function offsetAt(zone, t) {
  const name = new Intl.DateTimeFormat("en-US", {
    timeZone: zone,
    timeZoneName: "longOffset",
  })
    .formatToParts(new Date(t))
    .find((p) => p.type === "timeZoneName").value;
  const m = /GMT([+-])(\d\d):(\d\d)/.exec(name);
  return m ? (m[1] === "-" ? -1 : 1) * (+m[2] * 60 + +m[3]) : 0;
}
// Hospitable reports a UTC offset such as "-0600". Pick the named zone that fits it.
export function zoneFor(offset, address = {}, at = Date.now(), fallback = "UTC") {
  const m = /^([+-])(\d\d):?(\d\d)$/.exec(offset || "");
  const primary = address.country === "US" ? stateZone[address.state] : null;
  if (!m) return primary || fallback;
  const minutes = (m[1] === "-" ? -1 : 1) * (+m[2] * 60 + +m[3]);
  const year = new Date(at).getUTCFullYear();
  // Match the offset in effect now, or the zone's standard (winter) offset.
  const fits = (z) =>
    offsetAt(z, at) === minutes ||
    Math.min(offsetAt(z, Date.UTC(year, 0, 15)), offsetAt(z, Date.UTC(year, 6, 15))) === minutes;
  if (primary && fits(primary)) return primary;
  if (address.country === "US") {
    const match = usZones.find(fits);
    if (match) return match;
  }
  if (fits(fallback)) return fallback;
  if (minutes % 60 === 0)
    return minutes === 0
      ? "UTC"
      : "Etc/GMT" + (minutes > 0 ? "-" : "+") + Math.abs(minutes / 60);
  return primary || fallback;
}

export const relations = {
  duplicate:"Duplicate report", recurrence:"Repeat occurrence", related:"Related issue", unlink:"Remove link",
};

export function connections(issue) {
  const peers = new Map();
  for (const e of issue.events) {
    if (e.kind!=="link") continue;
    const key = JSON.stringify([e.peerHome,e.peerItem]);
    if (e.relation==="unlink") peers.delete(key);
    else peers.set(key,e);
  }
  return [...peers.values()];
}

// Stage all changes together. The store commits the group at one board revision.
export function applySelection(db, selection, change, at=Date.now()) {
  const key = r=>JSON.stringify([r.home,r.item]);
  const open = new Map(attention(db).map(r=>[key(r),r]));
  const issues = selection.map(r=>open.get(key(r)));
  check(issues.length && issues.length<=50 && issues.every(Boolean) && new Set(issues).size===issues.length,
    "Choose up to 50 different open issues.");
  const {action,relation,state} = change;
  const reason = change.reason?.trim() || "";
  const rows = [];
  let time = issues.reduce((max,r)=>Math.max(max,Date.parse(r.events.at(-1).time)+1),at);
  const add = (r,fields)=>rows.push({
    property:r.home,item:r.item,id:crypto.randomUUID(),time:new Date(time++).toISOString(),
    coverage:"complete",...fields,
  });
  if (action==="link") {
    const anchor = issues[Number(change.anchor)];
    check(issues.length>=2 && issues.includes(anchor) && Object.hasOwn(relations,relation),"Choose issues and a relationship.");
    const link = (r,peer)=>add(r,{kind:"link",peerHome:peer.home,peerItem:peer.item,relation,
      note:relations[relation]+" · "+peer.home+" · "+peer.item+(reason ? " — "+reason : "")});
    for (const r of issues) if (r!==anchor) {
      link(anchor,r);
      link(r,anchor);
    }
  } else for (const r of issues) {
    if (action==="owner") {
      const owner = change.owner.trim();
      add(r,{kind:"assign",owner,note:reason || (owner ? "Assigned to "+owner : "Unassigned")});
    } else if (action==="status") {
      add(r,{kind:"status",state,note:reason || "Moved to "+labelsOf(db)[state],
        ...(state==="waiting" && change.waitingFor && {waitingFor:change.waitingFor})});
    } else {
      check(action==="close" && reason,"Describe how you verified the fix.");
      add(r,{kind:"closed",outcome:"resolved",note:reason});
    }
  }
  ingest(db,rows,"Manual");
}

// Shared labels and assignment rules for the installed board and its server.
export const modelTasks={
  brief:"Daily priorities",triage:"New issue priority",signal:"Guest report review",
  summary:"Issue summary",next:"Suggested next step",
  guest:"Guest drafts",owner:"Owner drafts",vendor:"Vendor drafts",
};
export function modelFor(config,task){
  if(!Object.hasOwn(modelTasks,task)) return;
  const id=config?.routes?.[task] || config?.routes?.default;
  return config?.models?.find(m=>m.id===id);
}

// A short review aid, not a claim that every factual change can be detected.
export function addedDetails(facts,text){
  const terms=s=>s.toLowerCase().match(/\b(?:today|tonight|tomorrow|yesterday|noon|midnight|(?:mon|tues|wednes|thurs|fri|satur|sun)day)\b|[$£€]?\d+(?:[.:/]\d+)*(?:\s?[ap]m\b|%)?/g)||[];
  const known=new Set(terms(facts));
  const added=new Set(terms(text).filter(t=>!known.has(t)));
  const normalize=s=>s.toLowerCase().replaceAll("’","'").replace(/\b(i|we)'ll\b/g,"$1 will").replace(/\s+/g," ").trim();
  const original=new Set(facts.split(/[.!?\n]/).map(normalize));
  // Quote new commitments so the host can check exactly what was offered.
  for(const match of text.matchAll(/\b(?:i|we)(?:['’]ll|\s+(?:will|promise|guarantee|commit|shall))\b[^.!?\n]*/gi)){
    const statement=match[0].trim();
    if(!original.has(normalize(statement))) added.add("Possible promise · “"+statement+"”");
  }
  return [...added];
}
