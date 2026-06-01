import postgres from "postgres";
import { readFileSync } from "fs";
import { join } from "path";

const DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL) {
  console.error("DATABASE_URL is not set in .env.local");
  process.exit(1);
}

const sql = postgres(DATABASE_URL);

const files = [
  "supabase/schema.sql",
  "supabase/functions.sql",
  "supabase/storage.sql",
  "supabase/phase2-schema.sql",
  "supabase/seed.sql",
];

async function migrate() {
  for (const file of files) {
    const path = join(import.meta.dir, "..", file);
    const content = readFileSync(path, "utf-8");
    console.log(`Running ${file}...`);
    try {
      await sql.unsafe(content);
      console.log(`  Done!`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error(`  Error: ${msg}`);
    }
  }
  await sql.end();
  console.log("\nMigration complete!");
}

migrate();
