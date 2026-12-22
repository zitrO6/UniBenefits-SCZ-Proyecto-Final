const fs = require("node:fs");
fs.mkdirSync("portable/public", { recursive: true });
require("esbuild").buildSync({
  entryPoints: ["dist/src/main.js"],
  platform: "node",
  target: "node24",
  bundle: true,
  outfile: "portable/server.cjs",
  legalComments: "eof",
  external: [
    "@nestjs/microservices*",
    "@nestjs/websockets*",
    "@nestjs/platform-socket.io",
    "class-transformer*",
    "class-validator",
    "pg-native",
    "@fastify/static",
    "@nestjs/platform-fastify",
    "@nestjs/mapped-types",
    "@nestjs/swagger",
    "@nestjs/terminus",
    "@nestjs/config",
    "@nestjs/testing",
  ],
});
fs.cpSync("dist/public", "portable/public", { recursive: true });
