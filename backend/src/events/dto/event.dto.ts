import { Transform, Type } from 'class-transformer';
import { IsDate, IsEnum, IsNotEmpty, IsOptional, IsString, IsUrl, MaxLength } from 'class-validator';
import { EventStatus } from '@prisma/client';
import { trim } from '../../auth/dto/register.dto';

const emptyToNull = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() || null : value);

/**
 * What a customer may change on their own event (logistics + status).
 * No ownerId / template / invitation fields: those come from the approved request.
 */
export class UpdateEventDto {
  @IsOptional() @Transform(trim) @IsString() @IsNotEmpty() @MaxLength(150)
  title?: string;

  @IsOptional() @Transform(emptyToNull) @IsString() @MaxLength(150)
  hostNames?: string | null;

  @IsOptional() @Transform(emptyToNull) @IsString() @MaxLength(2000)
  message?: string | null;

  @IsOptional() @Type(() => Date) @IsDate()
  eventDate?: Date | null;

  @IsOptional() @Type(() => Date) @IsDate()
  endDate?: Date | null;

  @IsOptional() @Transform(emptyToNull) @IsString() @MaxLength(200)
  venue?: string | null;

  @IsOptional() @Transform(emptyToNull) @IsString() @MaxLength(300)
  venueAddress?: string | null;

  @IsOptional() @Transform(emptyToNull) @IsUrl({ protocols: ['https'], require_protocol: true }, { message: 'Map link must be an https:// URL' }) @MaxLength(500)
  mapUrl?: string | null;

  @IsOptional() @Transform(emptyToNull) @IsString() @MaxLength(100)
  dressCode?: string | null;

  @IsOptional() @Type(() => Date) @IsDate()
  rsvpDeadline?: Date | null;

  @IsOptional() @IsEnum(EventStatus)
  status?: EventStatus;
}
