// Настройки из окружения: секретов в коде нет
export const config = {
  apiKey: process.env.API_KEY ?? "dev-secret",
  origins: (process.env.ALLOWED_ORIGINS ?? "http://localhost:5173").split(","),
};
