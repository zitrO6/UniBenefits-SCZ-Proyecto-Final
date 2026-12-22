const password = require("node:crypto").randomBytes(20).toString("hex");
require("node:fs").writeFileSync(
  ".env",
  "POSTGRES_PASSWORD=" +
    password +
    "\nDATABASE_URL=postgresql://scz:" +
    password +
    "@127.0.0.1:5544/scz\n",
  { flag: "wx", mode: 0o600 },
);
console.log("Configuración local generada.");
