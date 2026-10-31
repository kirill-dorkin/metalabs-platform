// Метки для маршрутов и данные из токена
import { createParamDecorator, ExecutionContext, SetMetadata } from "@nestjs/common";

export type Role = "barista" | "admin";
export type TokenUser = { sub: number; role: Role };

// @Public() — маршрут без токена
export const IS_PUBLIC = "isPublic";
export const Public = () => SetMetadata(IS_PUBLIC, true);

// @Roles("admin") — кому можно. Без метки — любому сотруднику, который вошёл
export const ROLES = "roles";
export const Roles = (...roles: Role[]) => SetMetadata(ROLES, roles);

// @CurrentUser() — данные из проверенного токена: { sub, role }
export const CurrentUser = createParamDecorator((_data: unknown, context: ExecutionContext): TokenUser => context.switchToHttp().getRequest().user);
