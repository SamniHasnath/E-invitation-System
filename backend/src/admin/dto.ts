import { Transform } from 'class-transformer';
import { IsBoolean, IsEmail, IsEnum, IsIn, IsInt, IsNotEmpty, IsOptional, IsString, IsUUID, Matches, Max, MaxLength, Min } from 'class-validator';
import { EventStatus, InvitationStatus } from '@prisma/client';
import { PaginationDto } from './pagination.dto';

const trimmed = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() || undefined : value);

export class CustomerQueryDto extends PaginationDto {
  @IsOptional() @Transform(trimmed) @IsString() @MaxLength(100)
  q?: string;

  @IsOptional() @IsIn(['active', 'disabled', 'unverified'])
  status?: 'active' | 'disabled' | 'unverified';
}

export class EventQueryDto extends PaginationDto {
  @IsOptional() @Transform(trimmed) @IsString() @MaxLength(100)
  q?: string;

  @IsOptional() @IsEnum(EventStatus)
  status?: EventStatus;
}

export class InvitationQueryDto extends PaginationDto {
  @IsOptional() @Transform(trimmed) @IsString() @MaxLength(100)
  q?: string;

  @IsOptional() @IsEnum(InvitationStatus)
  status?: InvitationStatus;

  @IsOptional() @IsUUID()
  templateId?: string;
}

export class CustomerStatusDto {
  @IsBoolean()
  isActive: boolean;
}

export class UpdateSettingsDto {
  @IsOptional() @Transform(trimmed) @IsString() @IsNotEmpty() @MaxLength(80)
  siteName?: string;

  @IsOptional() @Transform(trimmed) @IsEmail()
  supportEmail?: string;

  @IsOptional() @IsBoolean()
  allowRegistration?: boolean;

  @IsOptional() @IsInt() @Min(1) @Max(5000)
  maxGuestsPerEvent?: number;

  @IsOptional() @IsInt() @Min(1) @Max(500)
  maxEventsPerCustomer?: number;

  @IsOptional() @IsString() @Matches(/^[A-Z]{3}$/, { message: 'Use a 3-letter currency code such as LKR, INR or USD' })
  currency?: string;

  @IsOptional() @IsBoolean()
  paymentsEnabled?: boolean;
}

export class PaymentQueryDto extends PaginationDto {
  /** Reference, customer name / email, template or website */
  @IsOptional() @Transform(trimmed) @IsString() @MaxLength(100)
  q?: string;

  @IsOptional() @IsIn(['SUCCEEDED', 'FAILED', 'REFUNDED'])
  status?: string;

  @IsOptional() @IsUUID()
  templateId?: string;

  @IsOptional() @IsIn(['7d', '30d', '90d', 'all'])
  range?: '7d' | '30d' | '90d' | 'all';
}
