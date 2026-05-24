import { IsString, IsEnum, IsOptional } from 'class-validator';
import { Role } from '../../common/enums';

export class UpdateUserDto {
  @IsOptional()
  @IsString()
  fullName?: string;

  @IsOptional()
  @IsEnum(Role, { message: 'role must be ADMIN or DEVELOPER' })
  role?: Role;
}
