// @Roles("admin") — кому можно. Без метки — любому, кто вошёл
import { SetMetadata } from "@nestjs/common";

export const ROLES = "roles";
export const Roles = (...roles: string[]) => SetMetadata(ROLES, roles);
