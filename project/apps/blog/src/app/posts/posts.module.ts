import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { PrismaPostsRepository } from './prisma-posts.repository';
import { PostsController } from './posts.controller';
import { PostsRepository } from './posts.repository';
import { PostsService } from './posts.service';

@Module({
  imports: [PrismaModule],
  controllers: [PostsController],
  providers: [
    { provide: PostsRepository, useClass: PrismaPostsRepository },
    PostsService,
  ],
  exports: [PostsService],
})
export class PostsModule {}
