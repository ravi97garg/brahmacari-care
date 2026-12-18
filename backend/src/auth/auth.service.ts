import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';

@Injectable()
export class AuthService {
  constructor(
    private readonly configService: ConfigService,
    private readonly jwtService: JwtService,
  ) {}

  isAuthRequired(): boolean {
    return this.configService.get<string>('AUTH_REQUIRED', 'true') !== 'false';
  }

  async login(username: string, password: string) {
    const expectedUser = this.configService.get<string>(
      'ADMIN_USERNAME',
      'admin',
    );
    const expectedPass = this.configService.get<string>(
      'ADMIN_PASSWORD',
      'changeme123',
    );

    if (username !== expectedUser) {
      throw new UnauthorizedException('Invalid username or password');
    }

    const isBcrypt =
      expectedPass.startsWith('$2a$') ||
      expectedPass.startsWith('$2b$') ||
      expectedPass.startsWith('$2y$');

    const matches = isBcrypt
      ? await bcrypt.compare(password, expectedPass)
      : password === expectedPass;

    if (!matches) {
      throw new UnauthorizedException('Invalid username or password');
    }

    const token = await this.jwtService.signAsync({
      sub: expectedUser,
      username: expectedUser,
    });

    return {
      accessToken: token,
      username: expectedUser,
    };
  }
}
