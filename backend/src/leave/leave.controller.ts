import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { OptionalJwtAuthGuard } from '../auth/optional-jwt.guard';
import {
  CreateLeaveApplicationDto,
  UpdateLeaveApplicationDto,
} from './leave.dto';
import { LeaveService } from './leave.service';

@Controller('leaves')
@UseGuards(OptionalJwtAuthGuard)
export class LeaveController {
  constructor(private readonly leaveService: LeaveService) {}

  @Get()
  findAll(
    @Query('devoteeId') devoteeId?: string,
    @Query('leaveType') leaveType?: string,
    @Query('status') status?: string,
  ) {
    return this.leaveService.findAll({ devoteeId, leaveType, status });
  }

  @Get('policy-report')
  getPolicyReport(
    @Query('windowDays') windowDays?: string,
    @Query('thresholdDays') thresholdDays?: string,
  ) {
    return this.leaveService.getPolicyReport({
      windowDays: windowDays ? Number(windowDays) : undefined,
      thresholdDays: thresholdDays ? Number(thresholdDays) : undefined,
    });
  }

  @Post()
  create(@Body() dto: CreateLeaveApplicationDto, @Req() req: any) {
    return this.leaveService.create(dto, req.user?.username ?? 'admin');
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() dto: UpdateLeaveApplicationDto,
    @Req() req: any,
  ) {
    return this.leaveService.update(id, dto, req.user?.username ?? 'admin');
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.leaveService.remove(id);
  }
}
