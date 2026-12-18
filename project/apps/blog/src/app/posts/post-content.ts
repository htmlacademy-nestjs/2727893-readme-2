import { BadRequestException } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { Post, PostStatus, PostType } from '@readme/shared-types';
import { CreatePostDto, UpdatePostDto } from './posts.dto';

type PostContent = Partial<Post> & Pick<Post, 'type' | 'status' | 'tags'>;
const contentKeys = [
  'status',
  'title',
  'videoUrl',
  'announcement',
  'text',
  'quote',
  'quoteAuthor',
  'photoId',
  'url',
  'description',
  'tags',
] as const;

export function validatePostContent(
  dto: CreatePostDto | UpdatePostDto,
  existing?: Post,
): PostContent {
  const previous = existing
    ? Object.fromEntries(contentKeys.map((key) => [key, existing[key]]))
    : {};
  const value = {
    ...previous,
    ...dto,
    type: existing?.type ?? (dto as CreatePostDto).type,
  };
  const input = plainToInstance(CreatePostDto, value);
  const errors = validateSync(input, {
    whitelist: true,
    forbidNonWhitelisted: true,
  });
  if (errors.length)
    throw new BadRequestException(
      errors.flatMap((error) => Object.values(error.constraints ?? {})),
    );
  const common = {
    type: input.type,
    status: input.status ?? PostStatus.Published,
    tags: [...new Set((input.tags ?? []).map((tag) => tag.toLowerCase()))],
    publishedAt: input.publishedAt
      ? new Date(input.publishedAt)
      : existing?.publishedAt,
  };
  switch (input.type) {
    case PostType.Video:
      return { ...common, title: input.title, videoUrl: input.videoUrl };
    case PostType.Text:
      return {
        ...common,
        title: input.title,
        announcement: input.announcement,
        text: input.text,
      };
    case PostType.Quote:
      return { ...common, quote: input.quote, quoteAuthor: input.quoteAuthor };
    case PostType.Photo:
      return { ...common, photoId: input.photoId };
    case PostType.Link:
      return { ...common, url: input.url, description: input.description };
    default:
      throw new BadRequestException('Unknown post type');
  }
}
