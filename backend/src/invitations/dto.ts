import { IsIn, IsObject, IsOptional, IsString, IsUUID, Matches, MaxLength, MinLength } from 'class-validator';

export class CreateInvitationDto {
  /** Start a new invitation website directly from a published template (no approval needed). */
  @IsOptional() @IsUUID('4')
  templateId?: string;

  /** Legacy: create from an APPROVED template request made before requests were removed. */
  @IsOptional() @IsUUID('4')
  requestId?: string;
}

/**
 * Customer edits. Each part is validated against the ORIGINAL template's rules:
 *  - values:            only fields the template marks editable, typed per field
 *  - theme:             only colours / fonts, and only if the template allows it
 *  - sectionOverrides:  only sections the template lets customers hide
 */
export class UpdateInvitationDto {
  @IsOptional() @IsObject()
  values?: Record<string, unknown>;

  @IsOptional() @IsObject()
  theme?: Record<string, unknown>;

  @IsOptional() @IsObject()
  sectionOverrides?: Record<string, unknown>;

  @IsOptional() @IsObject()
  settings?: Record<string, unknown>;

  @IsOptional() @IsString() @MinLength(3) @MaxLength(60) @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, { message: 'Use lowercase letters, numbers and single dashes' })
  slug?: string;
}

export class SlugCheckDto {
  @IsString() @MaxLength(80)
  slug: string;
}

/**
 * DEMO checkout. No real money moves and the full card number is never stored
 * (only the last 4 digits for the receipt). Replace with a real gateway later.
 */
export class DemoPaymentDto {
  @IsString() @MinLength(2) @MaxLength(80)
  cardName: string;

  @IsString() @Matches(/^[0-9 ]{12,23}$/, { message: 'Enter a valid card number' })
  cardNumber: string;

  @IsString() @Matches(/^(0[1-9]|1[0-2])\/\d{2}$/, { message: 'Use MM/YY' })
  expiry: string;

  @IsString() @Matches(/^\d{3,4}$/, { message: 'Enter the 3 or 4 digit security code' })
  cvc: string;
}

export class PublishDto {
  @IsOptional() @IsIn(['publish', 'unpublish'])
  action?: 'publish' | 'unpublish';
}
