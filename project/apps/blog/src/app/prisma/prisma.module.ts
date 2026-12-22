import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaService } from './prisma.service';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['apps/blog/.env', '.env'],
      validate: (env) => {
        if (
          typeof env.DATABASE_URL !== 'string' ||
          !/^postgres(?:ql)?:\/\//u.test(env.DATABASE_URL)
        ) {
          throw new Error('DATABASE_URL must be a PostgreSQL connection URL');
        }
        return env;
      },
    }),
  ],
  providers: [PrismaService],
  exports: [PrismaService],
})
export class PrismaModule {}
