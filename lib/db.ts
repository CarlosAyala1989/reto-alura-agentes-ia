import mysql, { type Pool } from "mysql2/promise";
import { config, hasDatabaseConfig } from "./config";

declare global {
  // eslint-disable-next-line no-var
  var __nexoMysqlPool: Pool | undefined;
}

export function getPool() {
  if (!hasDatabaseConfig()) return null;
  if (!global.__nexoMysqlPool) {
    global.__nexoMysqlPool = mysql.createPool({
      host: config.database.host,
      port: config.database.port,
      database: config.database.name,
      user: config.database.user,
      password: config.database.password,
      waitForConnections: true,
      connectionLimit: 8,
      queueLimit: 0,
      charset: "utf8mb4",
      enableKeepAlive: true,
      keepAliveInitialDelay: 0,
    });
  }
  return global.__nexoMysqlPool;
}

export async function canReachDatabase() {
  const pool = getPool();
  if (!pool) return false;
  try {
    await pool.query("SELECT 1");
    return true;
  } catch {
    return false;
  }
}
