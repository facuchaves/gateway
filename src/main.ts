require('newrelic');
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { join } from 'path';
import { AppModule } from './app.module';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import session from 'express-session';
import cookieParser from 'cookie-parser';
import { Logger } from '@nestjs/common';
import { WinstonModule } from 'nest-winston';
import { winstonConfig } from './logger/logger.config';
import { createValidationPipe } from './validation/create-validation.pipe';
import { HttpExceptionFilter } from './filters/http-exception.filter';

declare const module: any;

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    bufferLogs: true,
  });
  app.useLogger(WinstonModule.createLogger(winstonConfig));

  const config = new DocumentBuilder()
    .setTitle('Gateway CRUD')
    .setDescription(
      'CRUD HTTP de una entidad generica. Los errores usan statusCode, code y message.',
    )
    .setVersion(process.env.APP_VERSION || '1.0.0')
    .addTag('resource')
    .addTag('demo')
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/swagger', app, document);

  app.enableCors();
  app.useStaticAssets(
    process.env.STORAGE_LOCAL_PATH || join(process.cwd(), 'uploads'),
    {
      prefix: '/uploads/',
      setHeaders: (res, filePath) => {
        if (filePath.endsWith('.png')) {
          res.setHeader('Content-Type', 'image/png');
        } else if (filePath.endsWith('.jpeg') || filePath.endsWith('.jpg')) {
          res.setHeader('Content-Type', 'image/jpeg');
        } else if (filePath.endsWith('.webp')) {
          res.setHeader('Content-Type', 'image/webp');
        }
      },
    },
  );

  app.use(
    session({
      secret: 'my-secret',
      resave: false,
      saveUninitialized: false,
      name: 'session',
    }),
  );

  app.use(cookieParser());
  app.useGlobalPipes(createValidationPipe());
  app.useGlobalFilters(new HttpExceptionFilter());

  const PORT = process.env.PORT || 8080;

  await app.listen(PORT, () => {
    Logger.log(`Server listening on port ${PORT}...`, 'Bootstrap');
    Logger.log(
      `Service version: ${process.env.APP_VERSION || 'v1.0.0'}`,
      'Bootstrap',
    );
  });

  if (module.hot) {
    module.hot.accept();
    module.hot.dispose(() => app.close());
  }
}

bootstrap();
