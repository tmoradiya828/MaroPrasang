/**
 * Resets the local SQLite database: removes the file (plus WAL/SHM sidecars),
 * recreates the schema from src/lib/schema.sql and re-runs the seed.
 *
 * Usage: npm run db:reset   (or: npx tsx scripts/reset-db.ts)
 * Respects DATABASE_PATH, exactly like the app does.
 */
import { existsSync, rmSync } from "node:fs";
import path from "node:path";
import { databasePath, getDb, closeDb } from "../src/lib/db";

async function main() {
  const dbPath = databasePath();
  closeDb();
  for (const suffix of ["", "-wal", "-shm"]) {
    const file = `${dbPath}${suffix}`;
    if (existsSync(file)) {
      rmSync(file, { force: true });
      console.log(`removed ${file}`);
    }
  }
  // Derived artifacts (generated cards, uploaded imports/assets) become orphaned once the
  // database is gone, so clear them too. Only these known sub-folders next to the DB are touched.
  for (const folder of ["invitations", "imports", "uploads"]) {
    const dir = path.join(path.dirname(dbPath), folder);
    if (existsSync(dir)) {
      rmSync(dir, { recursive: true, force: true });
      console.log(`removed ${dir}`);
    }
  }
  const db = getDb();
  const one = (sql: string) => Number((db.prepare(sql).get() as { n: number } | undefined)?.n ?? 0);
  console.log(`database ready at ${dbPath}`);
  console.log(`  users:     ${one("SELECT COUNT(*) AS n FROM users")}`);
  console.log(`  plans:     ${one("SELECT COUNT(*) AS n FROM plans")}`);
  console.log(`  templates: ${one("SELECT COUNT(*) AS n FROM templates")}`);
  console.log(`  events:    ${one("SELECT COUNT(*) AS n FROM events")}`);
  console.log(`  guests:    ${one("SELECT COUNT(*) AS n FROM guests")}`);
  console.log("Demo users:");
  const users = db.prepare("SELECT name, email, role FROM users ORDER BY id LIMIT 5").all() as Array<{ name: string; email: string; role: string }>;
  for (const u of users) console.log(`  - ${u.email} (${u.role}) — ${u.name}`);
  console.log("Passwords: demo1234 / admin1234 (see README).");
  closeDb();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
