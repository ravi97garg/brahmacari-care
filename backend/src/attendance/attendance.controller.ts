import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Post,
  Put,
  Query,
  Req,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { DashboardStatusFilter } from '../common/attendance.constants';
import { OptionalJwtAuthGuard } from '../auth/optional-jwt.guard';
import { SaveDailyAttendanceDto, SaveMonthlyDevoteeDto } from './attendance.dto';
import { AttendanceService } from './attendance.service';

@Controller('attendance')
export class AttendanceController {
  constructor(private readonly attendanceService: AttendanceService) {}

  @Get('dashboard')
  getDashboard(
    @Query('fromMonth') fromMonth?: string,
    @Query('toMonth') toMonth?: string,
    @Query('includeHistorical') includeHistorical?: string,
    @Query('statusFilter') statusFilter?: DashboardStatusFilter,
  ) {
    return this.attendanceService.getDashboard({
      fromMonth,
      toMonth,
      includeHistorical: includeHistorical !== 'false',
      statusFilter: statusFilter || 'all',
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

  @Get('monthly-devotee')
  @UseGuards(OptionalJwtAuthGuard)
  getMonthlyDevoteeSheet(
    @Query('devoteeId') devoteeId: string,
    @Query('month') month?: string,
  ) {
    const targetMonth = month || new Date().toISOString().slice(0, 7);
    return this.attendanceService.getMonthlyDevoteeSheet(devoteeId, targetMonth);
  }

  @Put('monthly-devotee')
  @UseGuards(OptionalJwtAuthGuard)
  saveMonthlyDevoteeAttendance(
    @Body() dto: SaveMonthlyDevoteeDto,
    @Req() req: any,
  ) {
    return this.attendanceService.saveMonthlyDevoteeAttendance(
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
    @Query('status') status?: string,
  ) {
    return this.attendanceService.getDailyRange({ from, to, devoteeId, status });
  }

  @Post('import-excel')
  @UseGuards(OptionalJwtAuthGuard)
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 10 * 1024 * 1024 },
    }),
  )
  importExcel(
    @UploadedFile() file: Express.Multer.File,
    @Body('month') month?: string,
    @Body('sheetName') sheetName?: string,
    @Body('dryRun') dryRun?: string,
    @Body('createMissingDevotees') createMissingDevotees?: string,
    @Body('replaceMonth') replaceMonth?: string,
    @Req() req?: any,
  ) {
    if (!file) {
      throw new BadRequestException('Please attach an Excel file (.xlsx or .xls).');
    }

    return this.attendanceService.importExcel({
      buffer: file.buffer,
      month,
      sheetName,
      dryRun: dryRun === 'true',
      createMissingDevotees: createMissingDevotees === 'true',
      replaceMonth: replaceMonth === 'true',
      username: req?.user?.username ?? 'excel-import',
    });
  }
}
