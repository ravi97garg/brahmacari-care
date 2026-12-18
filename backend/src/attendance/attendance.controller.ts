import {
  Body,
  Controller,
  Get,
  Put,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { OptionalJwtAuthGuard } from '../auth/optional-jwt.guard';
import { SaveDailyAttendanceDto } from './attendance.dto';
import { AttendanceService } from './attendance.service';

@Controller('attendance')
export class AttendanceController {
  constructor(private readonly attendanceService: AttendanceService) {}

  @Get('dashboard')
  getDashboard(
    @Query('fromMonth') fromMonth?: string,
    @Query('toMonth') toMonth?: string,
    @Query('includeHistorical') includeHistorical?: string,
  ) {
    return this.attendanceService.getDashboard({
      fromMonth,
      toMonth,
      includeHistorical: includeHistorical !== 'false',
    });
  }

  @Get('daily')
  @UseGuards(OptionalJwtAuthGuard)
  getDailySheet(
    @Query('date') date?: string,
    @Query('includeInactive') includeInactive?: string,
  ) {
    const targetDate = date || new Date().toISOString().slice(0, 10);
    return this.attendanceService.getDailySheet(
      targetDate,
      includeInactive === 'true',
    );
  }

  @Put('daily')
  @UseGuards(OptionalJwtAuthGuard)
  saveDailyAttendance(@Body() dto: SaveDailyAttendanceDto, @Req() req: any) {
    return this.attendanceService.saveDailyAttendance(
      dto,
      req.user?.username ?? 'admin',
    );
  }

  @Get('daily/dates')
  @UseGuards(OptionalJwtAuthGuard)
  getMarkedDates(@Query('month') month?: string) {
    return this.attendanceService.getMarkedDates(month);
  }

  @Get('daily/range')
  @UseGuards(OptionalJwtAuthGuard)
  getDailyRange(
    @Query('from') from?: string,
    @Query('to') to?: string,
    @Query('devoteeId') devoteeId?: string,
  ) {
    return this.attendanceService.getDailyRange({ from, to, devoteeId });
  }
}
