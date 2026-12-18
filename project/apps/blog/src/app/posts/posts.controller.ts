import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import {
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiTags,
} from '@nestjs/swagger';
import { PostsService } from './posts.service';
import { CreatePostDto, PostResponseDto, UpdatePostDto } from './posts.dto';

@ApiTags('posts')
@ApiNotFoundResponse({ description: 'Post not found' })
@Controller('posts')
export class PostsController {
  constructor(private readonly posts: PostsService) {}
  @Post()
  @ApiCreatedResponse({ type: PostResponseDto })
  create(@Body() dto: CreatePostDto) {
    return this.posts.create(dto);
  }
  @Get()
  @ApiOkResponse({ type: PostResponseDto, isArray: true })
  findAll() {
    return this.posts.findAll();
  }
  @Get(':id')
  @ApiOkResponse({ type: PostResponseDto })
  getById(@Param('id') id: string) {
    return this.posts.getById(id);
  }
  @Patch(':id')
  @ApiOkResponse({ type: PostResponseDto })
  update(@Param('id') id: string, @Body() dto: UpdatePostDto) {
    return this.posts.update(id, dto);
  }
  @Delete(':id')
  @HttpCode(204)
  @ApiNoContentResponse()
  remove(@Param('id') id: string) {
    return this.posts.remove(id);
  }
}
