import type { Request } from 'express';
import type { UserRole } from '../user/schemas/user.schema.js';

export interface AuthenticatedRequest extends Request {
  user: {
    userId: string;
    role: UserRole;
  };
}
