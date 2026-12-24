import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync, type SQLInputValue } from "node:sqlite";
import type { Env } from "../src/shared/env";

// Pengganti D1 untuk test: SQLite in-memory bawaan Node (butuh Node >= 22.13)
// dengan semua migrasi di schema/ diterapkan. Hanya method D1 yang dipakai
// Worker (prepare/bind/first/all/run/batch) yang disediakan.

const SCHEMA_DIR = join(import.meta.dirname, "../schema");

function statement(db: DatabaseSync, sql: string, params: SQLInputValue[] = []) {
  return {
    bind: (...values: SQLInputValue[]) => statement(db, sql, values),
    async first<T>() {
      return (db.prepare(sql).get(...params) as T | undefined) ?? null;
    },
    async all<T>() {
      return { success: true, results: db.prepare(sql).all(...params) as T[] };
    },
    async run() {
      const result = db.prepare(sql).run(...params);
      return { success: true, meta: { changes: Number(result.changes) } };
    },
  };
}

export const PC_TOKEN = "test-pc-token";
export const MCP_TOKEN = "test-mcp-token";

export function createTestEnv(): { env: Env; db: DatabaseSync } {
  const db = new DatabaseSync(":memory:");

  // Migrasi rebuild tabel (DROP + RENAME) harus jalan tanpa penegakan FK.
  db.exec("PRAGMA foreign_keys = OFF");
  for (const file of readdirSync(SCHEMA_DIR).filter((f) => f.endsWith(".sql")).sort()) {
    db.exec(readFileSync(join(SCHEMA_DIR, file), "utf8"));
  }
  // D1 menegakkan FK, jadi test juga.
  db.exec("PRAGMA foreign_keys = ON");

  const d1 = {
    prepare: (sql: string) => statement(db, sql),
    async batch(statements: Array<ReturnType<typeof statement>>) {
      db.exec("BEGIN");
      try {
        const results = [];
        for (const s of statements) results.push(await s.run());
        db.exec("COMMIT");
        return results;
      } catch (error) {
        db.exec("ROLLBACK");
        throw error;
      }
    },
  };

  const env = {
    DB: d1 as unknown as Env["DB"],
    // Belum ada test lampiran; isi saat dibutuhkan.
    ATTACHMENTS_BUCKET: {} as Env["ATTACHMENTS_BUCKET"],
    PC_SYNC_TOKEN: PC_TOKEN,
    MCP_SYNC_TOKEN: MCP_TOKEN,
  };

  return { env, db };
}
