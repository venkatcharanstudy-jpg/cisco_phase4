import "dotenv/config";
import { readFile } from "node:fs/promises";
import mysql from "mysql2/promise";
import { products } from "./catalog.js";

let pool;

function getDatabaseName() {
  const name = process.env.DB_NAME || "goodfood";
  if (!/^[A-Za-z0-9_]+$/.test(name)) {
    throw new Error("DB_NAME may contain only letters, numbers, and underscores.");
  }
  return name;
}

export async function initializeDatabase() {
  const database = getDatabaseName();
  const host = process.env.DB_HOST || "127.0.0.1";
  const localAuthOptions = ["localhost", "127.0.0.1", "::1"].includes(host)
    ? { allowPublicKeyRetrieval: true }
    : {};
  const connection = await mysql.createConnection({
    host,
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    ...localAuthOptions,
  });

  try {
    await connection.query(
      `CREATE DATABASE IF NOT EXISTS \`${database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`,
    );
  } finally {
    await connection.end();
  }

  pool = mysql.createPool({
    host,
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database,
    ...localAuthOptions,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
  });

  const schema = await readFile(new URL("./schema.sql", import.meta.url), "utf8");
  for (const statement of schema.split(";").map((part) => part.trim()).filter(Boolean)) {
    await pool.query(statement);
  }

  await pool.query(
    `INSERT INTO products (id, name, category, description, price, image_url, tag)
     VALUES ?
     ON DUPLICATE KEY UPDATE image_url = VALUES(image_url)`,
    [products.map((product) => [
      product.id,
      product.name,
      product.category,
      product.description,
      product.price,
      product.imageUrl,
      product.tag,
    ])],
  );

  return pool;
}

export function getPool() {
  if (!pool) {
    throw new Error("The database has not been initialized.");
  }
  return pool;
}