import {
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiTags,
} from '@nestjs/swagger';
import {
  AccessClaims,
  AccessGuard,
  CurrentUser,
  OptionalAccessGuard,
} from '@readme/shared-auth';
import { PostsService } from './posts.service';
import {
  CommentResponseDto,
  CommentsPageDto,
  CreateCommentDto,
  CreatePostDto,
  PostResponseDto,
  PostsPageDto,
  UpdatePostDto,
} from './posts.dto';
import { CommentsQuery, PostsQuery, SearchQuery } from './posts.query';

@ApiTags('posts')
@ApiNotFoundResponse({ description: 'Post or comment not found' })
@Controller('posts')
export class PostsController {
  constructor(private readonly posts: PostsService) {}
  @Post()
  @UseGuards(AccessGuard)
  @ApiBearerAuth()
  @ApiCreatedResponse({ type: PostResponseDto })
  create(@Body() dto: CreatePostDto, @CurrentUser() user: AccessClaims) {
    return this.posts.create(dto, user.sub);
  }
  @Get()
  @ApiOkResponse({ type: PostsPageDto })
  findAll(@Query() query: PostsQuery) {
    return this.posts.findAll(query);
  }
  @Get('drafts')
  @UseGuards(AccessGuard)
  @ApiBearerAuth()
  @ApiOkResponse({ type: PostsPageDto })
  drafts(@Query() query: PostsQuery, @CurrentUser() user: AccessClaims) {
    return this.posts.drafts(query, user.sub);
  }
  @Get('search')
  @ApiOkResponse({ type: PostResponseDto, isArray: true })
  search(@Query() query: SearchQuery) {
    return this.posts.search(query.query);
  }
  @Get('feed')
  @UseGuards(AccessGuard)
  @ApiBearerAuth()
  @ApiOkResponse({ type: PostsPageDto })
  feed(
    @Query() query: PostsQuery,
    @CurrentUser() user: AccessClaims,
    @Headers('authorization') authorization: string,
  ) {
    return this.posts.feed(query, user.sub, authorization);
  }
  @Get('stats/:authorId')
  @ApiOkResponse({
    schema: { type: 'object', properties: { postsCount: { type: 'integer' } } },
  })
  countByAuthor(@Param('authorId', ParseUUIDPipe) id: string) {
    return this.posts.countByAuthor(id);
  }
  @Get(':id')
  @UseGuards(OptionalAccessGuard)
  @ApiOkResponse({ type: PostResponseDto })
  getById(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user?: AccessClaims,
  ) {
    return this.posts.getById(id, user?.sub);
  }
  @Patch(':id')
  @UseGuards(AccessGuard)
  @ApiBearerAuth()
  @ApiOkResponse({ type: PostResponseDto })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdatePostDto,
    @CurrentUser() user: AccessClaims,
  ) {
    return this.posts.update(id, dto, user.sub);
  }
  @Delete(':id')
  @UseGuards(AccessGuard)
  @ApiBearerAuth()
  @HttpCode(204)
  @ApiNoContentResponse()
  remove(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AccessClaims,
  ) {
    return this.posts.remove(id, user.sub);
  }
  @Post(':id/reposts')
  @UseGuards(AccessGuard)
  @ApiBearerAuth()
  @ApiCreatedResponse({ type: PostResponseDto })
  repost(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AccessClaims,
  ) {
    return this.posts.repost(id, user.sub);
  }
  @Put(':id/likes')
  @UseGuards(AccessGuard)
  @ApiBearerAuth()
  @HttpCode(204)
  @ApiNoContentResponse()
  like(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AccessClaims,
  ) {
    return this.posts.like(id, user.sub);
  }
  @Delete(':id/likes')
  @UseGuards(AccessGuard)
  @ApiBearerAuth()
  @HttpCode(204)
  @ApiNoContentResponse()
  unlike(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AccessClaims,
  ) {
    return this.posts.unlike(id, user.sub);
  }
  @Post(':id/comments')
  @UseGuards(AccessGuard)
  @ApiBearerAuth()
  @ApiCreatedResponse({ type: CommentResponseDto })
  addComment(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CreateCommentDto,
    @CurrentUser() user: AccessClaims,
  ) {
    return this.posts.addComment(id, user.sub, dto.text);
  }
  @Get(':id/comments')
  @ApiOkResponse({ type: CommentsPageDto })
  comments(
    @Param('id', ParseUUIDPipe) id: string,
    @Query() query: CommentsQuery,
  ) {
    return this.posts.comments(id, query);
  }
  @Delete(':id/comments/:commentId')
  @UseGuards(AccessGuard)
  @ApiBearerAuth()
  @HttpCode(204)
  @ApiNoContentResponse()
  removeComment(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('commentId', ParseUUIDPipe) commentId: string,
    @CurrentUser() user: AccessClaims,
  ) {
    return this.posts.removeComment(id, commentId, user.sub);
  }
}
