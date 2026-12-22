import {
  Body,
  Controller,
  Get,
  HttpCode,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import {
  AccessClaims,
  AccessGuard,
  AnonymousGuard,
  CurrentUser,
} from '@readme/shared-auth';
import { LoginUserDto, UserResponseDto } from '../users/users.dto';
import { UsersService } from '../users/users.service';
import { AuthService } from './auth.service';
import { ChangePasswordDto, RefreshTokenDto, TokenPairDto } from './auth.dto';

@ApiTags('authentication')
@ApiUnauthorizedResponse({ description: 'Invalid or missing credentials' })
@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly users: UsersService,
  ) {}
  @Post('login')
  @HttpCode(200)
  @UseGuards(AnonymousGuard)
  @ApiOkResponse({ type: TokenPairDto })
  login(@Body() dto: LoginUserDto) {
    return this.auth.login(dto);
  }
  @Post('refresh')
  @HttpCode(200)
  @ApiOkResponse({ type: TokenPairDto })
  refresh(@Body() dto: RefreshTokenDto) {
    return this.auth.refresh(dto.refreshToken);
  }
  @Post('logout')
  @HttpCode(204)
  @ApiNoContentResponse()
  logout(@Body() dto: RefreshTokenDto) {
    return this.auth.logout(dto.refreshToken);
  }
  @Patch('password')
  @HttpCode(204)
  @UseGuards(AccessGuard)
  @ApiBearerAuth()
  @ApiNoContentResponse()
  changePassword(
    @CurrentUser() user: AccessClaims,
    @Body() dto: ChangePasswordDto,
  ) {
    return this.auth.changePassword(user.sub, dto);
  }
  @Get('check')
  @UseGuards(AccessGuard)
  @ApiBearerAuth()
  @ApiOkResponse({ type: UserResponseDto })
  check(@CurrentUser() user: AccessClaims) {
    return this.users.getById(user.sub);
  }
}
