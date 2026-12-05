import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class TokenDto {
  @IsString()
  @IsNotEmpty({ message: 'Token is required' })
  @MaxLength(256)
  token: string;
}
