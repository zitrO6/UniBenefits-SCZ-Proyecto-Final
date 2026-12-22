const fs = require("node:fs"),
  path = require("node:path");
const files = Object.entries(require("../package-lock.json").packages).filter(
  ([name, p]) => name && !p.dev,
);
const credits = files.map(([name, p]) => {
  const file = fs
    .readdirSync(name)
    .find((n) => /^licen[sc]e(\.md|\.txt)?$/i.test(n));
  return [
    name.replace(/^node_modules\//, ""),
    p.version,
    p.license,
    p.resolved,
    file ? fs.readFileSync(path.join(name, file), "utf8") : "",
  ].join("\n");
});
fs.writeFileSync("portable/LICENCIAS.txt", credits.join("\n\n"));
