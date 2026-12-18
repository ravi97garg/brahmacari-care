import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { ServeStaticModule } from '@nestjs/serve-static';
import { existsSync } from 'fs';
import { join } from 'path';
import { AttendanceModule } from './attendance/attendance.module';
import { AuthModule } from './auth/auth.module';
import { DevoteesModule } from './devotees/devotees.module';
import { LeaveModule } from './leave/leave.module';

const frontendDistPath = join(__dirname, '..', '..', 'frontend', 'dist');
const optionalStaticImports = existsSync(frontendDistPath)
  ? [
      ServeStaticModule.forRoot({
        rootPath: frontendDistPath,
        exclude: ['/api/(.*)'],
      }),
    ]
  : [];

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env', '.env.local'],
    }),
    MongooseModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        uri:
          config.get<string>('MONGO_URI') ||
          config.get<string>('MONGODB_URI') ||
          'mongodb://localhost:27017/brahmachari_attendance',
      }),
    }),
    AuthModule,
    DevoteesModule,
    AttendanceModule,
    LeaveModule,
    ...optionalStaticImports,
  ],
})
export class AppModule {}
