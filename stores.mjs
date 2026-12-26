export function browserStore(storage, key) {
  let previous;
  return {
    async read() {
      previous = storage.getItem(key);
      return previous;
    },
    async write(data) {
      if (storage.getItem(key) !== previous)
        throw Error("Workspace changed. Reload before saving.");
      const encoded = JSON.stringify(data);
      storage.setItem(key, encoded);
      previous = encoded;
    },
    async poll() {
      const value = storage.getItem(key);
      if (value === previous) return null;
      previous = value;
      return value;
    },
  };
}
export function sqliteStore(request) {
  let revision;
  return {
    async read() {
      const r = await request("/workspace");
      if (!r.ok) throw Error("Cannot load workspace");
      const saved = await r.json();
      revision = saved.revision;
      return saved.data;
    },
    async write(data,restore = false) {
      const r = await request("/workspace", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ revision, data, restore }),
      });
      if (r.status === 403) throw Error((await r.json()).error);
      if (!r.ok)
        throw Error(
          r.status === 409
            ? "Workspace changed. Reload before saving."
            : "Could not save this change. Check the file and retry.",
        );
      revision++;
      if (r.headers?.get("content-type")?.includes("application/json"))
        return (await r.json().catch(()=>null))?.data;
    },
    // Returns the newer workspace when the AI connector or another window saved a change.
    async poll() {
      const r = await request("/workspace");
      if (!r.ok) return null;
      const saved = await r.json();
      if (saved.revision === revision) return null;
      revision = saved.revision;
      return saved.data;
    },
  };
}
