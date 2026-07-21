import { Role } from '../enums';

/**
 * Shape of `request.user` once a JWT has passed through JwtStrategy.
 * Used everywhere a controller/service needs to know "who is calling this?".
 */
export interface AuthenticatedUser {
  id: number;
  username: string;
  role: Role;
  jti: string;
}
