// Типы — как отвечает API
export type Role = "user" | "admin";
export type User = { id: number; email: string; name: string; role: Role };
export type Note = { id: number; text: string; userId: number; createdAt: string };
export type Pair = { accessToken: string; refreshToken: string };
