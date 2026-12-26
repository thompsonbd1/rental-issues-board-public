import { csv, fields } from "./core.mjs";
export function table(text, format) {
  if (format === "CSV") return csv(text);
  if (format !== "JSON") throw Error("Choose a CSV or JSON file.");
  const rows = JSON.parse(text);
  if (
    !Array.isArray(rows) ||
    !rows.length ||
    rows.some((r) => !r || typeof r !== "object" || Array.isArray(r))
  )
    throw Error(
      "Choose a JSON array of report objects. Use Backup & restore for workspace backups.",
    );
  const header = Object.keys(rows[0]);
  if (
    rows.some(
      (r) =>
        Object.keys(r).length !== header.length ||
        header.some((k) => !Object.hasOwn(r, k)),
    )
  )
    throw Error("Use the same keys for each JSON record.");
  return [header, ...rows.map((r) => header.map((k) => r[k]))];
}
export function mappedEvents([header, ...rows], map) {
  const idx = fields.map((k) => header.indexOf(map[k]));
  if (
    header.some((k) => !k.trim()) ||
    new Set(header).size !== header.length ||
    idx.includes(-1) ||
    new Set(idx).size !== fields.length
  )
    throw Error("Map a different column to every field.");
  return rows.map((row) => {
    if (row.length !== header.length) throw Error("Column count mismatch.");
    const e = Object.fromEntries(
      fields.map((k, i) => {
        const v = row[idx[i]];
        if (typeof v !== "string")
          throw Error("Use text for " + k + ". Quote IDs in JSON.");
        return [k, v.trim()];
      }),
    );
    if (!["report", "closed"].includes(e.kind))
      throw Error("Files support report and closed events only.");
    const extra = header.flatMap((k, i) =>
      idx.includes(i) ? [] : [[k, row[i]]],
    );
    for (const [key, value] of extra) {
      if (key === "category" && value) e.cause = value;
      if (key === "severity" && value && e.kind === "report") e.severity = value;
      if (key === "owner" && value && e.kind === "report") e.owner = value;
      if (key === "outcome" && value && e.kind === "closed") e.outcome = value;
    }
    if (extra.length)
      e.extra = Object.fromEntries(extra.sort(([a], [b]) => (a < b ? -1 : 1)));
    return e;
  });
}

export async function fetchHospitable(token, requestHomes = fetch) {
  const list = [];
  for (let page = 1; page <= 20; page++) {
    let r;
    try {
      r = await requestHomes(
        "https://public.api.hospitable.com/v2/properties?per_page=100&page=" + page,
        { redirect:"error", credentials:"omit", cache:"no-store", referrerPolicy:"no-referrer",
          headers: { Authorization: "Bearer " + token, Accept: "application/json" } },
      );
    } catch {
      throw Error("Couldn't reach Hospitable. Check your connection.");
    }
    if (r.status === 401 || r.status === 403) {
      const err = Error("Hospitable didn't accept that token.");
      err.token = true;
      throw err;
    }
    if (!r.ok) throw Error("Hospitable returned an error (" + r.status + "). Try again.");
    const body = await r.json();
    list.push(...(body.data || []));
    if (page >= (body.meta?.last_page || 1)) break;
  }
  return list;
}
