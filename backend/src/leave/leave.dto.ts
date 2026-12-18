import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsIn,
  IsMongoId,
  IsOptional,
  IsString,
  Matches,
  ValidateNested,
} from 'class-validator';
import { LEAVE_PURPOSES } from '../schemas/leave-application.schema';

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export class LeaveApprovalsDto {
  @IsOptional()
  @IsBoolean()
  sewaAuthority?: boolean;

  @IsOptional()
  @IsBoolean()
  ashramInCharge?: boolean;

  @IsOptional()
  @IsBoolean()
  vicePresident?: boolean;

  @IsOptional()
  @IsBoolean()
  templePresident?: boolean;
}

export class CreateLeaveApplicationDto {
  @IsMongoId()
  devoteeId: string;

  @IsOptional()
  @IsString()
  departmentService?: string;

  @IsString()
  @Matches(DATE_REGEX, { message: 'applicationDate must be YYYY-MM-DD' })
  applicationDate: string;

  @IsIn(['O', 'X'])
  leaveType: 'O' | 'X';

  @IsIn([...LEAVE_PURPOSES])
  purposeOfVisit: string;

  @IsOptional()
  @IsString()
  purposeOther?: string;

  @IsOptional()
  @IsString()
  destination?: string;

  @IsString()
  @Matches(DATE_REGEX, { message: 'departureDate must be YYYY-MM-DD' })
  departureDate: string;

  @IsOptional()
  @IsString()
  departureTime?: string;

  @IsString()
  @Matches(DATE_REGEX, { message: 'expectedReturnDate must be YYYY-MM-DD' })
  expectedReturnDate: string;

  @IsOptional()
  @IsString()
  expectedReturnTime?: string;

  @IsOptional()
  @IsString()
  @Matches(DATE_REGEX, { message: 'markFromDate must be YYYY-MM-DD' })
  markFromDate?: string;

  @IsOptional()
  @IsString()
  @Matches(DATE_REGEX, { message: 'markToDate must be YYYY-MM-DD' })
  markToDate?: string;

  @IsOptional()
  @IsArray()
  @IsMongoId({ each: true })
  accompanyingDevoteeIds?: string[];

  @IsOptional()
  @IsString()
  accompanyingDevoteesText?: string;

  @IsOptional()
  @IsBoolean()
  markAccompanying?: boolean;

  @IsOptional()
  @IsString()
  additionalDetails?: string;

  @IsOptional()
  @IsString()
  serviceArrangements?: string;

  @IsOptional()
  @IsBoolean()
  applicantConfirmed?: boolean;

  @IsOptional()
  @ValidateNested()
  @Type(() => LeaveApprovalsDto)
  approvals?: LeaveApprovalsDto;

  @IsOptional()
  @IsIn(['approved', 'pending', 'cancelled'])
  status?: 'approved' | 'pending' | 'cancelled';
}

export class UpdateLeaveApplicationDto {
  @IsOptional()
  @IsIn(['O', 'X'])
  leaveType?: 'O' | 'X';

  @IsOptional()
  @IsIn(['approved', 'pending', 'cancelled'])
  status?: 'approved' | 'pending' | 'cancelled';

  @IsOptional()
  @IsString()
  @Matches(DATE_REGEX)
  markFromDate?: string;

  @IsOptional()
  @IsString()
  @Matches(DATE_REGEX)
  markToDate?: string;

  @IsOptional()
  @ValidateNested()
  @Type(() => LeaveApprovalsDto)
  approvals?: LeaveApprovalsDto;

  @IsOptional()
  @IsString()
  destination?: string;

  @IsOptional()
  @IsString()
  additionalDetails?: string;
}
