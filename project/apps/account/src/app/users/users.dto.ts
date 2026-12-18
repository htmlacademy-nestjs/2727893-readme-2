import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsOptional, IsString, Length } from 'class-validator';
import { Transform } from 'class-transformer';

export class RegisterUserDto {
  @ApiProperty({ example: 'reader@example.com' })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsEmail()
  email!: string;

  @ApiProperty({ minLength: 3, maxLength: 50 })
  @IsString()
  @Length(3, 50)
  name!: string;

  @ApiProperty({ minLength: 6, maxLength: 12, writeOnly: true })
  @IsString()
  @Length(6, 12)
  password!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  avatarId?: string;
}

export class LoginUserDto {
  @ApiProperty({ example: 'reader@example.com' })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsEmail()
  email!: string;

  @ApiProperty({ writeOnly: true })
  @IsString()
  @Length(6, 12)
  password!: string;
}

export class UserResponseDto {
  @ApiProperty() id!: string;
  @ApiProperty() email!: string;
  @ApiProperty() name!: string;
  @ApiPropertyOptional() avatarId?: string;
  @ApiProperty({ type: String, format: 'date-time' }) createdAt!: Date;
}
