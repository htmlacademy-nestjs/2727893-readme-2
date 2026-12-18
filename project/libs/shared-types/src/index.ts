export enum PostType {
  Video = 'video',
  Text = 'text',
  Quote = 'quote',
  Photo = 'photo',
  Link = 'link',
}

export enum PostStatus {
  Published = 'published',
  Draft = 'draft',
}

export interface User {
  id: string;
  email: string;
  name: string;
  passwordHash: string;
  avatarId?: string;
  createdAt: Date;
}

export type PublicUser = Omit<User, 'passwordHash'>;

export interface Post {
  id: string;
  authorId: string;
  type: PostType;
  status: PostStatus;
  title?: string;
  videoUrl?: string;
  announcement?: string;
  text?: string;
  quote?: string;
  quoteAuthor?: string;
  photoId?: string;
  url?: string;
  description?: string;
  tags: string[];
  createdAt: Date;
  publishedAt: Date;
  isRepost: boolean;
  originalId?: string;
  originalAuthorId?: string;
  likesCount?: number;
  commentsCount?: number;
}

export interface Comment {
  id: string;
  postId: string;
  authorId: string;
  text: string;
  createdAt: Date;
}

export interface FileMetadata {
  id: string;
  originalName: string;
  mimeType: string;
  size: number;
  path: string;
  createdAt: Date;
}

export interface Page<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}

export interface Repository<T extends { id: string }> {
  findById(id: string): Promise<T | null>;
  findAll(): Promise<T[]>;
  save(entity: T): Promise<T>;
  delete(id: string): Promise<boolean>;
}
