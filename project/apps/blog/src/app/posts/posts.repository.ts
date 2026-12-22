import {
  Comment,
  Page,
  Post,
  PostStatus,
  Repository,
} from '@readme/shared-types';
import { CommentsQuery, PostsQuery } from './posts.query';

export abstract class PostsRepository implements Repository<Post> {
  abstract findById(id: string): Promise<Post | null>;
  abstract findAll(): Promise<Post[]>;
  abstract save(post: Post): Promise<Post>;
  abstract create(post: Post): Promise<Post>;
  abstract update(post: Post): Promise<Post>;
  abstract delete(id: string): Promise<boolean>;
  abstract list(
    query: PostsQuery,
    status?: PostStatus,
    authorIds?: string[],
  ): Promise<Page<Post>>;
  abstract search(query: string): Promise<Post[]>;
  abstract countByAuthor(authorId: string): Promise<number>;
  abstract addComment(
    postId: string,
    authorId: string,
    text: string,
  ): Promise<Comment>;
  abstract getComment(id: string): Promise<Comment | null>;
  abstract removeComment(id: string): Promise<void>;
  abstract listComments(
    postId: string,
    query: CommentsQuery,
  ): Promise<Page<Comment>>;
  abstract like(postId: string, userId: string): Promise<void>;
  abstract unlike(postId: string, userId: string): Promise<void>;
}
