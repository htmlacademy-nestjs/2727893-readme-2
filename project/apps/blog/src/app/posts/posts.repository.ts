import { Injectable } from '@nestjs/common';
import { MemoryRepository } from '@readme/shared-core';
import { Post } from '@readme/shared-types';

@Injectable()
export class PostsRepository extends MemoryRepository<Post> {}
