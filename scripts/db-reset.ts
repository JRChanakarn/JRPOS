import postgres from "postgres";

const DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL) {
  console.error("DATABASE_URL is not set in .env.local");
  process.exit(1);
}

const sql = postgres(DATABASE_URL);

async function reset() {
  console.log("Dropping all tables...");
  await sql.unsafe(`
    DROP TABLE IF EXISTS order_items CASCADE;
    DROP TABLE IF EXISTS orders CASCADE;
    DROP TABLE IF EXISTS product_variants CASCADE;
    DROP TABLE IF EXISTS products CASCADE;
    DROP TABLE IF EXISTS categories CASCADE;
    DROP FUNCTION IF EXISTS decrement_stock;
  `);
  console.log("Done! Run 'bun db:migrate' to recreate.");
  await sql.end();
}

reset();
