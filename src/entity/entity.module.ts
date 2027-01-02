import { Logger, Module } from '@nestjs/common';
import { CacheModule } from '@nestjs/cache-manager';
import { EntityController } from './entity.controller';
import { DemoController } from '../demo/demo.controller';
import { EntityService } from './entity.service';
//import * as redisStore from 'cache-manager-redis-store';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { GenericEntity } from './entities/generic-entity.entity';
import { GenericEntityRepository } from './entity.repository';
import { STORAGE_ADAPTER } from '../storage/storage.adapter';
import { createStorageAdapter } from '../storage/storage.factory';

@Module({
  imports: [
    ConfigModule.forRoot({
      envFilePath: ['.env.local', '.env'],
    }),
    CacheModule.register(),
    // CacheModule.register({
    //   store: redisStore,
    //   host: 'localhost',
    //   port: 6379,
    // })
    TypeOrmModule.forFeature([GenericEntity]),
  ],
  controllers: [EntityController, DemoController],
  providers: [
    EntityService,
    Logger,
    GenericEntityRepository,
    {
      provide: STORAGE_ADAPTER,
      useFactory: createStorageAdapter,
    },
  ],
})
export class EntityModule {}
