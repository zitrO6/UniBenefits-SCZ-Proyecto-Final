const fs = require("node:fs");
require("esbuild").buildSync({
  entryPoints: ["web/main.tsx"],
  bundle: true,
  minify: true,
  outdir: "dist/public",
  loader: { ".woff2": "file", ".ttf": "file" },
  define: { "process.env.NODE_ENV": '"production"' },
});
fs.copyFileSync("web/index.html", "dist/public/index.html");
