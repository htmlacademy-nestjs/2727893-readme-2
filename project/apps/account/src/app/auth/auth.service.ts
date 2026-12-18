import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { JwtService } from '@nestjs/jwt';
import { Model } from 'mongoose';
import { createHash } from 'node:crypto';
import { isUUID } from 'class-validator';
import {
  ACCESS_AUDIENCE,
  REFRESH_AUDIENCE,
  TOKEN_ISSUER,
} from '@readme/shared-auth';
import { newId } from '@readme/shared-core';
import { PublicUser } from '@readme/shared-types';
import { UsersService } from '../users/users.service';
import { LoginUserDto } from '../users/users.dto';
import { RefreshSession } from './session.schema';
import { ChangePasswordDto, TokenPairDto } from './auth.dto';

interface RefreshClaims {
  sub: string;
  jti: string;
  tokenUse: 'refresh';
}
const tokenHash = (token: string) =>
  createHash('sha256').update(token).digest('hex');

@Injectable()
export class AuthService {
  private readonly refreshSecret: string;
  constructor(
    private readonly users: UsersService,
    private readonly jwt: JwtService,
    @InjectModel(RefreshSession.name)
    private readonly sessions: Model<RefreshSession>,
    config: ConfigService,
  ) {
    this.refreshSecret = config.getOrThrow<string>('JWT_REFRESH_SECRET');
    if (
      this.refreshSecret.length < 32 ||
      this.refreshSecret === config.get('JWT_ACCESS_SECRET')
    )
      throw new Error(
        'JWT_REFRESH_SECRET must be separate and contain at least 32 characters',
      );
  }

  private async issue(user: PublicUser): Promise<TokenPairDto> {
    const jti = newId();
    const accessToken = await this.jwt.signAsync(
      { sub: user.id, email: user.email, name: user.name, tokenUse: 'access' },
      { audience: ACCESS_AUDIENCE },
    );
    const refreshToken = await this.jwt.signAsync(
      { sub: user.id, jti, tokenUse: 'refresh' },
      {
        secret: this.refreshSecret,
        audience: REFRESH_AUDIENCE,
        issuer: TOKEN_ISSUER,
        algorithm: 'HS256',
        expiresIn: 604800,
      },
    );
    await this.sessions.create({
      _id: jti,
      userId: user.id,
      tokenHash: tokenHash(refreshToken),
      expiresAt: new Date(Date.now() + 604800000),
    });
    return { accessToken, refreshToken, expiresIn: 900 };
  }

  async login(dto: LoginUserDto) {
    return this.issue(await this.users.login(dto));
  }

  private async consume(refreshToken: string): Promise<RefreshClaims> {
    let claims: RefreshClaims;
    try {
      claims = await this.jwt.verifyAsync<RefreshClaims>(refreshToken, {
        secret: this.refreshSecret,
        issuer: TOKEN_ISSUER,
        audience: REFRESH_AUDIENCE,
        algorithms: ['HS256'],
      });
      if (
        claims.tokenUse !== 'refresh' ||
        !isUUID(claims.sub) ||
        !isUUID(claims.jti)
      )
        throw new Error('Invalid claims');
    } catch {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }
    const session = await this.sessions
      .findOneAndDelete({
        _id: claims.jti,
        userId: claims.sub,
        tokenHash: tokenHash(refreshToken),
        expiresAt: { $gt: new Date() },
      })
      .exec();
    if (!session)
      throw new UnauthorizedException('Refresh token has been used or revoked');
    return claims;
  }

  async refresh(refreshToken: string) {
    const claims = await this.consume(refreshToken);
    return this.issue(await this.users.getById(claims.sub));
  }

  async logout(refreshToken: string): Promise<void> {
    await this.consume(refreshToken);
  }

  async changePassword(id: string, dto: ChangePasswordDto): Promise<void> {
    await this.users.changePassword(id, dto.currentPassword, dto.newPassword);
    await this.sessions.deleteMany({ userId: id }).exec();
  }
}
