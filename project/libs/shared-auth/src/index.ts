import {
  CanActivate,
  createParamDecorator,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  Module,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { isUUID } from 'class-validator';

export const TOKEN_ISSUER = 'readme';
export const ACCESS_AUDIENCE = 'readme-api';
export const REFRESH_AUDIENCE = 'readme-refresh';

export interface AccessClaims {
  sub: string;
  email: string;
  name: string;
  tokenUse: 'access';
}

@Injectable()
export class AccessGuard implements CanActivate {
  constructor(protected readonly jwt: JwtService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const header = request.headers.authorization;
    if (typeof header !== 'string' || !/^Bearer \S+$/iu.test(header))
      throw new UnauthorizedException('Bearer access token is required');
    try {
      const claims = await this.jwt.verifyAsync<AccessClaims>(header.slice(7), {
        issuer: TOKEN_ISSUER,
        audience: ACCESS_AUDIENCE,
        algorithms: ['HS256'],
      });
      if (
        claims.tokenUse !== 'access' ||
        !isUUID(claims.sub) ||
        typeof claims.email !== 'string'
      )
        throw new Error('Invalid claims');
      request.user = claims;
      return true;
    } catch {
      throw new UnauthorizedException('Invalid or expired access token');
    }
  }
}

@Injectable()
export class OptionalAccessGuard extends AccessGuard {
  override async canActivate(context: ExecutionContext): Promise<boolean> {
    if (!context.switchToHttp().getRequest().headers.authorization) return true;
    return super.canActivate(context);
  }
}

@Injectable()
export class AnonymousGuard extends OptionalAccessGuard {
  override async canActivate(context: ExecutionContext): Promise<boolean> {
    await super.canActivate(context);
    if (context.switchToHttp().getRequest().user)
      throw new ForbiddenException(
        'This operation is available to anonymous clients only',
      );
    return true;
  }
}

export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): AccessClaims | undefined =>
    context.switchToHttp().getRequest().user,
);

@Module({
  imports: [
    ConfigModule,
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const secret = config.getOrThrow<string>('JWT_ACCESS_SECRET');
        if (secret.length < 32)
          throw new Error('JWT_ACCESS_SECRET must have at least 32 characters');
        return {
          secret,
          signOptions: {
            algorithm: 'HS256',
            issuer: TOKEN_ISSUER,
            audience: ACCESS_AUDIENCE,
            expiresIn: 900,
          },
        };
      },
    }),
  ],
  providers: [AccessGuard, OptionalAccessGuard, AnonymousGuard],
  exports: [JwtModule, AccessGuard, OptionalAccessGuard, AnonymousGuard],
})
export class AccessAuthModule {}
