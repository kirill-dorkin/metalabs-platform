import { INestApplication, ValidationPipe } from '@nestjs/common'

const FRONT = 'http://localhost:5173'

export function setup(app: INestApplication) {
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }))
  app.enableCors({ origin: FRONT })
  app.setGlobalPrefix('/api')
}
