import { PartialType } from '@nestjs/mapped-types';
import { Transform, Type } from 'class-transformer';
import { IsDate, IsEmail, IsEnum, IsIn, IsInt, IsNotEmpty, IsOptional, IsString, IsUUID, Max, MaxLength, Min, ValidateNested } from 'class-validator';
import { RequestStatus } from '@prisma/client';
import { trim } from '../auth/dto/register.dto';
import { PaginationDto } from '../admin/pagination.dto';

const strOrNull = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() || null : value);

/** Category-specific names (whichever apply to the chosen category). */
export class RequestDetailsDto {
  @IsOptional() @Transform(strOrNull) @IsString() @MaxLength(150) hostNames?: string | null;
  @IsOptional() @Transform(strOrNull) @IsString() @MaxLength(60) brideName?: string | null;
  @IsOptional() @Transform(strOrNull) @IsString() @MaxLength(60) groomName?: string | null;
  @IsOptional() @Transform(strOrNull) @IsString() @MaxLength(60) partnerOne?: string | null;
  @IsOptional() @Transform(strOrNull) @IsString() @MaxLength(60) partnerTwo?: string | null;
  @IsOptional() @Transform(strOrNull) @IsString() @MaxLength(60) celebrantName?: string | null;
  @IsOptional() @Transform(strOrNull) @IsString() @MaxLength(10) age?: string | null;
  @IsOptional() @Transform(strOrNull) @IsString() @MaxLength(10) years?: string | null;
  @IsOptional() @Transform(strOrNull) @IsString() @MaxLength(80) companyName?: string | null;
}

/** What a customer submits to request a template. No status / owner / review fields. */
export class CreateRequestDto {
  @IsUUID('4', { message: 'Please choose a template' })
  templateId: string;

  @Transform(trim) @IsString() @IsNotEmpty({ message: 'Please give your event a title' }) @MaxLength(150)
  eventTitle: string;

  @IsOptional() @Type(() => Date) @IsDate()
  eventDate?: Date | null;

  @IsOptional() @Transform(strOrNull) @IsString() @MaxLength(200)
  venue?: string | null;

  @IsOptional() @Transform(strOrNull) @IsString() @MaxLength(300)
  venueAddress?: string | null;

  @IsOptional() @IsInt() @Min(1) @Max(100000)
  guestEstimate?: number | null;

  @IsOptional() @Transform(strOrNull) @IsString() @MaxLength(100)
  contactName?: string | null;

  @IsOptional() @Transform(({ value }) => (typeof value === 'string' ? value.trim().toLowerCase() || null : value)) @IsEmail() @MaxLength(254)
  contactEmail?: string | null;

  @IsOptional() @Transform(strOrNull) @IsString() @MaxLength(30)
  contactPhone?: string | null;

  @IsOptional() @Transform(strOrNull) @IsString() @MaxLength(1000)
  message?: string | null;

  @IsOptional() @Transform(strOrNull) @IsString() @MaxLength(1000)
  specialRequirements?: string | null;

  @IsOptional() @Transform(strOrNull) @IsString() @MaxLength(500)
  photoPreferences?: string | null;

  @IsOptional() @ValidateNested() @Type(() => RequestDetailsDto)
  details?: RequestDetailsDto;
}

export class UpdateRequestDto extends PartialType(CreateRequestDto) {}

export class RequestMessageDto {
  @Transform(trim) @IsString() @IsNotEmpty({ message: 'Please write a message' }) @MaxLength(1000)
  message: string;
}

/** Admin decision. A note is required when rejecting or asking for more information. */
export class ReviewRequestDto {
  @IsIn([RequestStatus.APPROVED, RequestStatus.REJECTED, RequestStatus.NEEDS_INFORMATION, RequestStatus.PENDING])
  status: RequestStatus;

  @IsOptional() @Transform(strOrNull) @IsString() @MaxLength(1000)
  message?: string | null;
}

export class RequestQueryDto extends PaginationDto {
  @IsOptional() @Transform(({ value }) => (typeof value === 'string' ? value.trim() || undefined : value)) @IsString() @MaxLength(100)
  q?: string;

  @IsOptional() @IsEnum(RequestStatus)
  status?: RequestStatus;

  @IsOptional() @IsUUID()
  categoryId?: string;
}
