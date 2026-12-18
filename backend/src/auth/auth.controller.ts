import {
  Body,
  Controller,
  Get,
  Headers,
  Post,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { IsNotEmpty, IsString } from 'class-validator';
import { AuthService } from './auth.service';

class LoginDto {
  @IsString()
  @IsNotEmpty()
  username: string;

  @IsString()
  @IsNotEmpty()
  password: string;
}

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  @Get('status')
  async status(@Headers('authorization') authHeader?: string) {
    const authRequired = this.authService.isAuthRequired();
    if (!authRequired) {
      return { authRequired: false, authenticated: true, username: 'open-mode' };
    }

    const token = authHeader?.startsWith('Bearer ')
      ? authHeader.slice(7)
      : null;

    if (!token) {
      return { authRequired: true, authenticated: false };
    }

    try {
      const payload = await this.jwtService.verifyAsync(token, {
        secret: this.configService.get<string>(
          'JWT_SECRET',
          'dev-insecure-jwt-secret-change-me',
        ),
      });
      return {
        authRequired: true,
        authenticated: true,
        username: payload.username,
      };
    } catch {
      return { authRequired: true, authenticated: false };
    }
  }

  @Post('login')
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto.username, dto.password);
  }
}
