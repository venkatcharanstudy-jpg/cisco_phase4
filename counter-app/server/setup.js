import { initializeDatabase, getPool } from "./db.js";

try {
  await initializeDatabase();
  await getPool().end();
  console.log("GoodFood database and tables are ready.");
} catch (error) {
  console.error(`Database setup failed: ${error.message}`);
  process.exitCode = 1;
}