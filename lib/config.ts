const asPositiveInt = (value: string | undefined, fallback: number) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : fallback;
};

export const config = {
  storageMode: process.env.STORAGE_MODE === "memory" ? "memory" : "mysql",
  maxUploadBytes: asPositiveInt(process.env.MAX_UPLOAD_MB, 10) * 1024 * 1024,
  deepseek: {
    apiKey: process.env.DEEPSEEK_API_KEY ?? "",
    baseUrl: (process.env.DEEPSEEK_BASE_URL ?? "https://api.deepseek.com").replace(/\/$/, ""),
    model: process.env.DEEPSEEK_MODEL ?? "deepseek-v4-pro",
  },
  database: {
    host: process.env.DATABASE_HOST ?? "",
    port: asPositiveInt(process.env.DATABASE_PORT, 3306),
    name: process.env.DATABASE_NAME ?? "agente_corporativo",
    user: process.env.DATABASE_USER ?? "",
    password: process.env.DATABASE_PASSWORD ?? "",
  },
};

export const hasDatabaseConfig = () =>
  config.storageMode === "mysql" &&
  Boolean(config.database.host && config.database.user && config.database.password && config.database.name);
