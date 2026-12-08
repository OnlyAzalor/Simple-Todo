import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { AdminGuard } from './admin.guard.js';

describe('AdminGuard', () => {
  const guard = new AdminGuard();

  it('allows admins and rejects ordinary users', () => {
    const contextFor = (role: 'user' | 'admin') => {
      const request = { user: { userId: 'user-id', role } };
      return {
        switchToHttp: () => ({ getRequest: () => request }),
      } as ExecutionContext;
    };

    expect(guard.canActivate(contextFor('admin'))).toBe(true);
    expect(() => guard.canActivate(contextFor('user'))).toThrow(
      ForbiddenException,
    );
  });
});
