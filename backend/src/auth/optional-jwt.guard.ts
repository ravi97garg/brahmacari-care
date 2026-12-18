import {
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AuthGuard } from '@nestjs/passport';

@Injectable()
export class OptionalJwtAuthGuard extends AuthGuard('jwt') {
  constructor(private readonly configService: ConfigService) {
    super();
  }

  canActivate(context: ExecutionContext) {
    const authRequired =
      this.configService.get<string>('AUTH_REQUIRED', 'true') !== 'false';
    if (!authRequired) {
      const req = context.switchToHttp().getRequest();
      req.user = { username: 'open-mode' };
      return true;
    }
    return super.canActivate(context);
  }

  handleRequest(err: any, user: any) {
    if (err || !user) {
      throw err || new UnauthorizedException('Admin login required');
    }
    return user;
  }
}
