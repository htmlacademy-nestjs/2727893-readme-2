import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import {
  ArrayMaxSize,
  IsArray,
  IsEnum,
  IsISO8601,
  IsOptional,
  IsString,
  IsUUID,
} from 'class-validator';
import { PostStatus, PostType } from '@readme/shared-types';

export class CreatePostDto {
  @ApiProperty({ enum: PostType }) @IsEnum(PostType) type!: PostType;
  @ApiProperty() @IsUUID() authorId!: string;
  @ApiPropertyOptional({ enum: PostStatus, default: PostStatus.Published })
  @IsOptional()
  @IsEnum(PostStatus)
  status?: PostStatus;
  @ApiPropertyOptional() @IsOptional() @IsString() title?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() videoUrl?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() announcement?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() text?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() quote?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() quoteAuthor?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() photoId?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() url?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() description?: string;
  @ApiPropertyOptional({ type: [String], maxItems: 8 })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(8)
  @IsString({ each: true })
  tags?: string[];
  @ApiPropertyOptional({ format: 'date-time' })
  @IsOptional()
  @IsISO8601()
  publishedAt?: string;
}

export class UpdatePostDto extends PartialType(CreatePostDto) {}

export class PostResponseDto extends CreatePostDto {
  @ApiProperty() id!: string;
  @ApiProperty({ type: String, format: 'date-time' }) createdAt!: Date;
  @ApiProperty() isRepost!: boolean;
  @ApiPropertyOptional() originalId?: string;
  @ApiPropertyOptional() originalAuthorId?: string;
}
