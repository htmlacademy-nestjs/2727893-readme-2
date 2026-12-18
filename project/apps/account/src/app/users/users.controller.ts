import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  AccessClaims,
  AccessGuard,
  AnonymousGuard,
  CurrentUser,
} from '@readme/shared-auth';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiBearerAuth,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiTags,
} from '@nestjs/swagger';
import { UsersService } from './users.service';
import { RegisterUserDto, UserResponseDto } from './users.dto';

@ApiTags('users')
@Controller('users')
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Post('register')
  @UseGuards(AnonymousGuard)
  @ApiCreatedResponse({ type: UserResponseDto })
  @ApiConflictResponse({ description: 'Email is already registered' })
  @ApiBadRequestResponse({ description: 'Invalid registration data' })
  register(@Body() dto: RegisterUserDto) {
    return this.users.register(dto);
  }

  @Get('me/subscriptions')
  @UseGuards(AccessGuard)
  @ApiBearerAuth()
  @ApiOkResponse({
    schema: { type: 'array', items: { type: 'string', format: 'uuid' } },
  })
  following(@CurrentUser() user: AccessClaims) {
    return this.users.following(user.sub);
  }

  @Post(':id/subscribe')
  @HttpCode(204)
  @UseGuards(AccessGuard)
  @ApiBearerAuth()
  @ApiNoContentResponse()
  subscribe(
    @CurrentUser() user: AccessClaims,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.users.subscribe(user.sub, id);
  }

  @Delete(':id/subscribe')
  @HttpCode(204)
  @UseGuards(AccessGuard)
  @ApiBearerAuth()
  @ApiNoContentResponse()
  unsubscribe(
    @CurrentUser() user: AccessClaims,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.users.unsubscribe(user.sub, id);
  }

  @Get(':id')
  @ApiOkResponse({ type: UserResponseDto })
  @ApiNotFoundResponse({ description: 'User not found' })
  getById(@Param('id', ParseUUIDPipe) id: string) {
    return this.users.getById(id);
  }
}
