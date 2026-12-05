import { PartialType } from '@nestjs/mapped-types';
import { Transform, Type } from 'class-transformer';
import { ArrayMaxSize, ArrayMinSize, IsArray, IsBoolean, IsEmail, IsEnum, IsInt, IsNotEmpty, IsOptional, IsString, IsUUID, Max, MaxLength, Min, ValidateNested } from 'class-validator';
import { RsvpStatus } from '@prisma/client';
import { trim } from '../../auth/dto/register.dto';

const emailOrNull = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim().toLowerCase() || null : value);
const strOrNull = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() || null : value);

/** No eventId field: the event comes from the ownership-checked route param. */
export class CreateGuestDto {
  @Transform(trim) @IsString() @IsNotEmpty() @MaxLength(100)
  name: string;

  @IsOptional() @Transform(emailOrNull) @IsEmail() @MaxLength(254)
  email?: string | null;

  @IsOptional() @Transform(strOrNull) @IsString() @MaxLength(30)
  phone?: string | null;

  @IsOptional() @Transform(strOrNull) @IsString() @MaxLength(100)
  companyName?: string | null;

  @IsOptional() @Transform(strOrNull) @IsString() @MaxLength(100)
  jobTitle?: string | null;

  @IsOptional() @Transform(strOrNull) @IsString() @MaxLength(60)
  groupName?: string | null;

  @IsOptional() @IsInt() @Min(1) @Max(20)
  partySize?: number;

  @IsOptional() @Transform(strOrNull) @IsString() @MaxLength(300)
  notes?: string | null;

  /** Shown to the guest on their personal invitation */
  @IsOptional() @Transform(strOrNull) @IsString() @MaxLength(20)
  tableNumber?: string | null;
}

/** Hosts can also record replies they received by phone / in person. */
export class UpdateGuestDto extends PartialType(CreateGuestDto) {
  @IsOptional() @IsEnum(RsvpStatus)
  rsvpStatus?: RsvpStatus;

  @IsOptional() @IsInt() @Min(0) @Max(20)
  attendingCount?: number | null;

  @IsOptional() @Transform(strOrNull) @IsString() @MaxLength(300)
  dietary?: string | null;
}

export class BulkGuestsDto {
  @IsArray() @ArrayMinSize(1) @ArrayMaxSize(1000) @ValidateNested({ each: true }) @Type(() => CreateGuestDto)
  guests: CreateGuestDto[];
}

/** Mark invitations as sent (or not) after sharing links outside the platform. */
export class MarkSentDto {
  @IsArray() @ArrayMinSize(1) @ArrayMaxSize(1000) @IsUUID('4', { each: true })
  guestIds: string[];

  @IsBoolean()
  sent: boolean;
}
