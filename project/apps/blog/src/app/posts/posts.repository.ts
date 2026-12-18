import { Post, Repository } from '@readme/shared-types';

export abstract class PostsRepository implements Repository<Post> {
  abstract findById(id: string): Promise<Post | null>;
  abstract findAll(): Promise<Post[]>;
  abstract save(post: Post): Promise<Post>;
  abstract delete(id: string): Promise<boolean>;
}
