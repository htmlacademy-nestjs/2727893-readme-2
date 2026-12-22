import {
  BadGatewayException,
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { FileMetadataClient, newId } from '@readme/shared-core';
import { Post, PostStatus, PostType } from '@readme/shared-types';
import { CreatePostDto, UpdatePostDto } from './posts.dto';
import { CommentsQuery, PostsQuery } from './posts.query';
import { PostsRepository } from './posts.repository';
import { validatePostContent } from './post-content';

@Injectable()
export class PostsService {
  constructor(
    private readonly posts: PostsRepository,
    private readonly files: FileMetadataClient,
    private readonly config: ConfigService,
  ) {}

  async create(dto: CreatePostDto, authorId: string): Promise<Post> {
    const content = validatePostContent(dto);
    if (content.type === PostType.Photo && content.photoId)
      await this.files.validateImage(content.photoId, 1024 * 1024);
    const now = new Date();
    return this.posts.create({
      ...content,
      id: newId(),
      authorId,
      createdAt: now,
      publishedAt: now,
      isRepost: false,
    });
  }
  async findAll(query: PostsQuery) {
    return this.posts.list(query);
  }
  async drafts(query: PostsQuery, authorId: string) {
    return this.posts.list(query, PostStatus.Draft, [authorId]);
  }
  async search(query: string) {
    return this.posts.search(query);
  }
  async countByAuthor(authorId: string) {
    return { postsCount: await this.posts.countByAuthor(authorId) };
  }

  async getById(id: string, requesterId?: string): Promise<Post> {
    const post = await this.posts.findById(id);
    if (
      !post ||
      (post.status === PostStatus.Draft && post.authorId !== requesterId)
    )
      throw new NotFoundException('Post not found');
    return post;
  }
  private async owned(id: string, authorId: string): Promise<Post> {
    const post = await this.getById(id, authorId);
    if (post.authorId !== authorId)
      throw new ForbiddenException(
        'Only the author can change this publication',
      );
    return post;
  }
  async update(
    id: string,
    dto: UpdatePostDto,
    authorId: string,
  ): Promise<Post> {
    const post = await this.owned(id, authorId);
    const content = validatePostContent(dto, post);
    if (content.type === PostType.Photo && content.photoId)
      await this.files.validateImage(content.photoId, 1024 * 1024);
    return this.posts.update({
      ...post,
      ...content,
      publishedAt: content.publishedAt ?? post.publishedAt,
    });
  }
  async remove(id: string, authorId: string): Promise<void> {
    await this.owned(id, authorId);
    if (!(await this.posts.delete(id)))
      throw new NotFoundException('Post not found');
  }
  private async published(id: string): Promise<Post> {
    const post = await this.getById(id);
    if (post.status !== PostStatus.Published)
      throw new NotFoundException('Post not found');
    return post;
  }
  async repost(id: string, authorId: string): Promise<Post> {
    const source = await this.published(id);
    const originalAuthorId = source.originalAuthorId ?? source.authorId;
    if (source.authorId === authorId || originalAuthorId === authorId)
      throw new BadRequestException('Cannot repost your own publication');
    const now = new Date();
    return this.posts.create({
      ...source,
      id: newId(),
      authorId,
      originalId: source.originalId ?? source.id,
      originalAuthorId,
      isRepost: true,
      createdAt: now,
      publishedAt: now,
    });
  }
  async like(id: string, userId: string): Promise<void> {
    await this.published(id);
    await this.posts.like(id, userId);
  }
  async unlike(id: string, userId: string): Promise<void> {
    await this.published(id);
    await this.posts.unlike(id, userId);
  }
  async addComment(id: string, authorId: string, text: string) {
    await this.published(id);
    return this.posts.addComment(id, authorId, text);
  }
  async comments(id: string, query: CommentsQuery) {
    await this.published(id);
    return this.posts.listComments(id, query);
  }
  async removeComment(
    postId: string,
    commentId: string,
    authorId: string,
  ): Promise<void> {
    const comment = await this.posts.getComment(commentId);
    if (!comment || comment.postId !== postId)
      throw new NotFoundException('Comment not found');
    if (comment.authorId !== authorId)
      throw new ForbiddenException('Only the author can remove this comment');
    await this.posts.removeComment(commentId);
  }
  async feed(query: PostsQuery, authorId: string, authorization: string) {
    const base =
      this.config.get<string>('ACCOUNT_URL') ?? 'http://127.0.0.1:3000';
    let response: Response;
    try {
      response = await fetch(`${base}/api/users/me/subscriptions`, {
        headers: { authorization },
        signal: AbortSignal.timeout(5000),
      });
    } catch {
      throw new BadGatewayException('Account service is unavailable');
    }
    if (!response.ok)
      throw new BadGatewayException('Cannot read subscriptions');
    const following = (await response.json()) as string[];
    return this.posts.list(query, PostStatus.Published, [
      ...new Set([authorId, ...following]),
    ]);
  }
}
