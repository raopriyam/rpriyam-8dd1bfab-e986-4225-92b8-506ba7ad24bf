import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AppModule } from './app/app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const configService = app.get(ConfigService);
  const httpAdapter = app.getHttpAdapter();
  const instance = httpAdapter.getInstance();

  const port = Number(configService.get('PORT') ?? 3333);
  const corsOrigin = configService.get('CORS_ORIGIN') ?? '*';

  app.enableCors({ origin: corsOrigin });
  instance.disable('etag');
  app.use((_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    next();
  });
  app.setGlobalPrefix('api');
  app.useGlobalPipes(
    new ValidationPipe({ transform: true, whitelist: true }),
  );

  await app.listen(port);
  console.log(`[ ready ] http://localhost:${port}/api`);
}

bootstrap();
