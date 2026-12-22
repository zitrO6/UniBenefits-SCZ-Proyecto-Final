import { Pool } from "pg";
import { ConflictException } from "@nestjs/common";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import type { DatabaseSync } from "node:sqlite";

// Control optimista de versiones. Cada escritura es una instrucción atómica.
export interface Store {
  get<T>(key: string): Promise<T | null>;
  save(key: string, value: unknown, version: number): Promise<void>;
  close(): Promise<void>;
}
const ddl =
  "CREATE TABLE IF NOT EXISTS scz_documents (id TEXT PRIMARY KEY, body TEXT NOT NULL, version INTEGER NOT NULL)";
const stale = () =>
  new ConflictException(
    "Se guardó otro cambio. Actualizá la pantalla e intentá de nuevo.",
  );
export async function database(url?: string, dir = "data"): Promise<Store> {
  if (url) {
    const pool = new Pool({
      connectionString: url,
      connectionTimeoutMillis: 4000,
    });
    await pool.query(ddl);
    return {
      async get(key) {
        const r = await pool.query(
          "SELECT body FROM scz_documents WHERE id=$1",
          [key],
        );
        return r.rowCount ? JSON.parse(r.rows[0].body) : null;
      },
      async save(key, value, v) {
        const r = await pool.query(
          v
            ? "UPDATE scz_documents SET body=$2, version=version+1 WHERE id=$1 AND version=$3"
            : "INSERT INTO scz_documents VALUES($1,$2,1) ON CONFLICT DO NOTHING",
          v ? [key, JSON.stringify(value), v] : [key, JSON.stringify(value)],
        );
        if (!r.rowCount) throw stale();
      },
      async close() {
        await pool.end();
      },
    };
  }
  mkdirSync(dir, { recursive: true });
  const db: DatabaseSync = new (require("node:sqlite").DatabaseSync)(
    join(dir, "scz.sqlite"),
  );
  db.exec(ddl);
  return {
    async get(key) {
      const row = db
        .prepare("SELECT body FROM scz_documents WHERE id=?")
        .get(key);
      return row ? JSON.parse(String(row.body)) : null;
    },
    async save(key, value, v) {
      const json = JSON.stringify(value);
      const r = v
        ? db
            .prepare(
              "UPDATE scz_documents SET body=?,version=version+1 WHERE id=? AND version=?",
            )
            .run(json, key, v)
        : db
            .prepare("INSERT OR IGNORE INTO scz_documents VALUES(?,?,1)")
            .run(key, json);
      if (!r.changes) throw stale();
    },
    async close() {
      db.close();
    },
  };
}
