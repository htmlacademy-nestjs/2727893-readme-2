import { Injectable, NotFoundException } from '@nestjs/common';
import { newId } from '@readme/shared-core';
import { Post, PostStatus } from '@readme/shared-types';
import { CreatePostDto, UpdatePostDto } from './posts.dto';
import { PostsRepository } from './posts.repository';

@Injectable()
export class PostsService {
  constructor(private readonly posts: PostsRepository) {}

  async create(dto: CreatePostDto): Promise<Post> {
    const now = new Date();
    return this.posts.save({
      ...dto,
      id: newId(),
      tags: [...new Set((dto.tags ?? []).map((tag) => tag.toLowerCase()))],
      createdAt: now,
      publishedAt: now,
      status: dto.status ?? PostStatus.Published,
      isRepost: false,
    });
  }

  async findAll() {
    return (await this.posts.findAll())
      .filter((post) => post.status === PostStatus.Published)
      .sort((a, b) => b.publishedAt.getTime() - a.publishedAt.getTime())
      .slice(0, 25);
  }

  async getById(id: string): Promise<Post> {
    const post = await this.posts.findById(id);
    if (!post) throw new NotFoundException('Post not found');
    return post;
  }

  async update(id: string, dto: UpdatePostDto): Promise<Post> {
    const post = await this.getById(id);
    return this.posts.save({
      ...post,
      ...dto,
      publishedAt: dto.publishedAt
        ? new Date(dto.publishedAt)
        : post.publishedAt,
      tags: dto.tags
        ? [...new Set(dto.tags.map((tag) => tag.toLowerCase()))]
        : post.tags,
    });
  }

  async remove(id: string): Promise<void> {
    await this.getById(id);
    await this.posts.delete(id);
  }
}
