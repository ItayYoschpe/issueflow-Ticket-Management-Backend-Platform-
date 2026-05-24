import { IsString, IsEmail, IsEnum, IsOptional } from 'class-validator';
import { Role } from '../../common/enums';

export class CreateUserDto {
  @IsString()
  username: string;

  @IsEmail()
  email: string;

  @IsString()
  fullName: string;

  @IsEnum(Role, { message: 'role must be ADMIN or DEVELOPER' })
  role: Role;

  @IsOptional()
  @IsString()
  password?: string;
}
