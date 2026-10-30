// Точка входа для Vercel: весь /api платформы — одна функция. Страницы и курс отдаёт CDN из dist/.
import { createPlatform } from '../server/app.js';

export default createPlatform();
