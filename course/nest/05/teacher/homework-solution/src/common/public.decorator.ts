// @Public(): метка «сюда можно без ключа»
import { SetMetadata } from "@nestjs/common";

export const Public = () => SetMetadata("isPublic", true);
