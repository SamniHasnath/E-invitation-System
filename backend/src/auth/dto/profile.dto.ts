import { Transform } from 'class-transformer';
import { IsNotEmpty, IsString, Matches, MaxLength, MinLength } from 'class-validator';
import { PASSWORD_MAX_LENGTH, PASSWORD_MESSAGE, PASSWORD_REGEX } from '../../common/utils/password-policy';
import { trim } from './register.dto';

/** Profile changes. Email and role are deliberately not editable here. */
export class UpdateProfileDto {
  @Transform(trim) @IsString() @IsNotEmpty({ message: 'Full name is required' }) @MinLength(2) @MaxLength(100)
  name: string;
}

export class ChangePasswordDto {
  @IsString() @IsNotEmpty({ message: 'Enter your current password' }) @MaxLength(PASSWORD_MAX_LENGTH)
  currentPassword: string;

  @IsString() @MaxLength(PASSWORD_MAX_LENGTH) @Matches(PASSWORD_REGEX, { message: PASSWORD_MESSAGE })
  password: string;

  @IsString() @IsNotEmpty({ message: 'Please confirm your password' })
  confirmPassword: string;
}
