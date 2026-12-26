const fs = require("node:fs");
const read = (f) => fs.readFileSync(f, "utf8");
const {version,releaseRepository}=JSON.parse(read("package.json"));
const [, ,mode,output,origin]=process.argv;
const portable=mode==="--portable";
if(portable && (!output || !origin || new URL(origin).origin!==origin || !origin.startsWith("https://")))
  throw Error("Provide a filename and HTTPS origin for portable updates.");
const code = [
  'const boardVersion='+JSON.stringify(version)+', releaseRepo='+JSON.stringify(portable ? "" : releaseRepository || "")+';',
  'const portableOrigin='+JSON.stringify(portable ? origin : "")+';',
  read("releases.mjs").replace(/^export /gm,""),
  read("core.mjs").replace(/^export /gm, ""),
  ...["sources.mjs", "stores.mjs", "ui.mjs"].map((f) =>
    read(f)
      .replace(/^import [\s\S]*?from ["']\.\/[^"']+["'];?/gm, "")
      .replace(/^export /gm, ""),
  ),
]
  .join("\n;\n")
  .replace(
    /['"](juniper|cedar|birch)\.svg['"]/g,
    (_, name) =>
      "'data:image/svg+xml;base64," +
      fs.readFileSync(name + ".svg").toString("base64") +
      "'",
  );
fs.writeFileSync(
  portable ? output : "Issues Board.html",
  read("index.html").replace("<!doctype html>", "<!doctype html>\n<!--\n"+read("LICENSE")+"-->").replace(
    '<script type="module" src="ui.mjs"></script>',
    () => '<script type="module">' + code + "</script>",
  ),
  portable ? {flag:"wx"} : {},
);
