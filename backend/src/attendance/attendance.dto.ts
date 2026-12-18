import { Type } from 'class-transformer';
import {
  IsArray,
  IsIn,
  IsMongoId,
  IsOptional,
  IsString,
  Matches,
  ValidateNested,
} from 'class-validator';
import {
  ATTENDANCE_STATUSES,
  NullableAttendanceStatus,
} from '../common/attendance.constants';

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export class ProgramStatusesDto {
  @IsOptional()
  @IsIn([...ATTENDANCE_STATUSES, null])
  mangalaArti?: NullableAttendanceStatus;

  @IsOptional()
  @IsIn([...ATTENDANCE_STATUSES, null])
  japa?: NullableAttendanceStatus;

  @IsOptional()
  @IsIn([...ATTENDANCE_STATUSES, null])
  guruPuja?: NullableAttendanceStatus;

  @IsOptional()
  @IsIn([...ATTENDANCE_STATUSES, null])
  sbClass?: NullableAttendanceStatus;
}

export class DailyEntryDto {
  @IsMongoId()
  devoteeId: string;

  @ValidateNested()
  @Type(() => ProgramStatusesDto)
  programs: ProgramStatusesDto;

  @IsOptional()
  @IsString()
  remarks?: string;
}

export class SaveDailyAttendanceDto {
  @IsString()
  @Matches(DATE_REGEX, { message: 'date must be in YYYY-MM-DD format' })
  date: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => DailyEntryDto)
  entries: DailyEntryDto[];
}
