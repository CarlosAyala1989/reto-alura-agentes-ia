import dotenv from "dotenv";
import fs from "node:fs/promises";
import mysql from "mysql2/promise";

dotenv.config({ path: ".env.local" });
dotenv.config();

const required = ["DATABASE_HOST", "DATABASE_PORT", "DATABASE_NAME", "DATABASE_USER", "DATABASE_PASSWORD"];
const missing = required.filter((key) => !process.env[key]);
if (missing.length) {
  console.error(`Faltan variables de base de datos: ${missing.join(", ")}`);
  process.exit(1);
}

const databaseName = process.env.DATABASE_NAME;
if (!/^[a-zA-Z0-9_]+$/.test(databaseName)) {
  console.error("DATABASE_NAME solo puede contener letras, números y guion bajo.");
  process.exit(1);
}

const connection = await mysql.createConnection({
  host: process.env.DATABASE_HOST,
  port: Number(process.env.DATABASE_PORT),
  user: process.env.DATABASE_USER,
  password: process.env.DATABASE_PASSWORD,
  multipleStatements: true,
  connectTimeout: 10000,
});

await connection.query(`CREATE DATABASE IF NOT EXISTS \`${databaseName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
await connection.changeUser({ database: databaseName });
const schema = await fs.readFile(new URL("../sql/schema.sql", import.meta.url), "utf8");
await connection.query(schema);
await connection.end();
console.log(`Base de datos ${databaseName} y tablas inicializadas correctamente.`);
