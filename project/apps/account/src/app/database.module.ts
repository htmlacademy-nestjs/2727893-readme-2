import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['apps/account/.env', '.env'],
      validate: (env) => {
        if (
          typeof env.MONGO_URL !== 'string' ||
          !/^mongodb(?:\+srv)?:\/\//u.test(env.MONGO_URL)
        ) {
          throw new Error('MONGO_URL must be a MongoDB connection URL');
        }
        return env;
      },
    }),
    MongooseModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        uri: config.getOrThrow<string>('MONGO_URL'),
        serverSelectionTimeoutMS: 5000,
      }),
    }),
  ],
})
export class DatabaseModule {}
