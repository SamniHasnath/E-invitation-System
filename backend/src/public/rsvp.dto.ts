import { Transform } from 'class-transformer';
import { IsEmail, IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

const strOrNull = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() || null : value);

/**
 * A guest's reply. Either `guestToken` (personal link) identifies the guest,
 * or — when the host allows open RSVP — `name` + `email` create a guest record.
 */
export class RsvpDto {
  @IsIn(['ACCEPTED', 'DECLINED', 'MAYBE'], { message: 'Please choose whether you can attend' })
  status: 'ACCEPTED' | 'DECLINED' | 'MAYBE';

  @IsOptional() @IsString() @MaxLength(120)
  guestToken?: string;

  @IsOptional() @Transform(strOrNull) @IsString() @MaxLength(100)
  name?: string | null;

  @IsOptional() @Transform(({ value }) => (typeof value === 'string' ? value.trim().toLowerCase() || null : value)) @IsEmail({}, { message: 'Please enter a valid email' }) @MaxLength(254)
  email?: string | null;

  @IsOptional() @Transform(strOrNull) @IsString() @MaxLength(30)
  phone?: string | null;

  @IsOptional() @Transform(strOrNull) @IsString() @MaxLength(100)
  companyName?: string | null;

  @IsOptional() @Transform(strOrNull) @IsString() @MaxLength(100)
  jobTitle?: string | null;

  /** Required when accepting (if the host collects it); capped at the guest's party size. */
  @IsOptional() @IsInt({ message: 'Tell us how many people are coming' }) @Min(1) @Max(20)
  attendingCount?: number;

  @IsOptional() @Transform(strOrNull) @IsString() @MaxLength(300)
  dietary?: string | null;

  @IsOptional() @Transform(strOrNull) @IsString() @MaxLength(500)
  message?: string | null;
}
