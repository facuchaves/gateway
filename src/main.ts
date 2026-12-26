require('newrelic');
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { join } from 'path';
import { AppModule } from './app.module';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { Transport } from '@nestjs/microservices';
import { SecuritySchemeObject } from '@nestjs/swagger/dist/interfaces/open-api-spec.interface';
import session from 'express-session';
import cookieParser from 'cookie-parser';

import { Logger, ValidationPipe } from '@nestjs/common';
const fs = require('fs');
declare const module: any;

import { WinstonModule } from 'nest-winston';
import { winstonConfig } from './logger/logger.config';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    bufferLogs: true,
  });
  app.useLogger(WinstonModule.createLogger(winstonConfig));

  const config = new DocumentBuilder()
    .setTitle('CRUDX Example')
    .setDescription(
      'This is a litlle but very complete CRUDX for an generic entity.',
    )
    .setVersion(process.env.APP_VERSION || '1.0.0')
    .addTag('Recourses')
    // .addServer('https://')
    // .addServer('http://localhost:8080/')
    .addCookieAuth('x-token', {
      name: 'x-token',
      description: 'here is a description, maybe can give a default value',
    } as SecuritySchemeObject)
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/swagger', app, document);

  app.enableCors();
  app.useStaticAssets(
    process.env.STORAGE_LOCAL_PATH || join(process.cwd(), 'uploads'),
    { prefix: '/uploads/' },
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
  app.useGlobalPipes(new ValidationPipe({ whitelist: true }));
  
  const PORT = process.env.PORT || 8080;

  await app.listen(PORT, () => {
    Logger.log(`Server listening on port ${PORT}...`, 'Bootstrap');
    Logger.log(`Service version: ${process.env.APP_VERSION || 'v1.0.0'}`, 'Bootstrap');
  });

  if (module.hot) {
    module.hot.accept();
    module.hot.dispose(() => app.close());
  }
}

bootstrap();
