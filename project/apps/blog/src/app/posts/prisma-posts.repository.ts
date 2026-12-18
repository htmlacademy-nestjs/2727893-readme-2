import { Injectable } from '@nestjs/common';
import { Post as DatabasePost, Prisma } from '@prisma/client';
import { Post, PostStatus, PostType } from '@readme/shared-types';
import { PostsRepository } from './posts.repository';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class PrismaPostsRepository extends PostsRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  private toEntity(record: DatabasePost): Post {
    return {
      ...record,
      type: record.type as PostType,
      status: record.status as PostStatus,
      title: record.title ?? undefined,
      videoUrl: record.videoUrl ?? undefined,
      announcement: record.announcement ?? undefined,
      text: record.text ?? undefined,
      quote: record.quote ?? undefined,
      quoteAuthor: record.quoteAuthor ?? undefined,
      photoId: record.photoId ?? undefined,
      url: record.url ?? undefined,
      description: record.description ?? undefined,
      originalId: record.originalId ?? undefined,
      originalAuthorId: record.originalAuthorId ?? undefined,
    };
  }

  async findById(id: string): Promise<Post | null> {
    const record = await this.prisma.post.findUnique({ where: { id } });
    return record ? this.toEntity(record) : null;
  }

  async findAll(): Promise<Post[]> {
    return (await this.prisma.post.findMany()).map((record) =>
      this.toEntity(record),
    );
  }

  async save(post: Post): Promise<Post> {
    const data: Prisma.PostUncheckedCreateInput = {
      ...post,
      title: post.title ?? null,
      videoUrl: post.videoUrl ?? null,
      announcement: post.announcement ?? null,
      text: post.text ?? null,
      quote: post.quote ?? null,
      quoteAuthor: post.quoteAuthor ?? null,
      photoId: post.photoId ?? null,
      url: post.url ?? null,
      description: post.description ?? null,
      originalId: post.originalId ?? null,
      originalAuthorId: post.originalAuthorId ?? null,
    };
    return this.toEntity(
      await this.prisma.post.upsert({
        where: { id: post.id },
        create: data,
        update: data,
      }),
    );
  }

  async delete(id: string): Promise<boolean> {
    return (await this.prisma.post.deleteMany({ where: { id } })).count > 0;
  }
}
