import { UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Model, Types } from 'mongoose';
import { User } from './schemas/user.schema.js';
import { UserService } from './user.service.js';

describe('UserService', () => {
  const create = vi.fn();
  const findOne = vi.fn();
  const signAsync = vi.fn().mockResolvedValue('signed-token');
  const service = new UserService(
    { create, findOne } as unknown as Model<User>,
    { signAsync } as unknown as JwtService,
  );

  beforeEach(() => {
    vi.clearAllMocks();
    signAsync.mockResolvedValue('signed-token');
  });

  it('stores a password hash and returns a safe user with a token', async () => {
    const userId = new Types.ObjectId();
    create.mockImplementation(async (data: Record<string, unknown>) => ({
      ...data,
      _id: userId,
      role: 'user',
    }));

    const result = await service.register({
      email: '  person@example.com ',
      password: 'correct horse battery',
      name: 'Person',
      role: 'admin',
    });

    const storedUser = create.mock.calls[0][0] as Record<string, unknown>;
    expect(storedUser.email).toBe('person@example.com');
    expect(storedUser.passwordHash).not.toBe('correct horse battery');
    expect(storedUser.passwordHash).toMatch(/^[\da-f]{32}:[\da-f]{128}$/);
    expect(create.mock.calls[0][0]).not.toHaveProperty('role');
    expect(result).toEqual({
      accessToken: 'signed-token',
      user: {
        id: userId.toString(),
        email: 'person@example.com',
        name: 'Person',
        role: 'user',
      },
    });
  });

  it('accepts a correct password and rejects an incorrect one', async () => {
    const userId = new Types.ObjectId();
    let storedUser: Record<string, unknown> | undefined;
    create.mockImplementation(async (data: Record<string, unknown>) => {
      storedUser = { ...data, _id: userId, role: 'user' };
      return storedUser;
    });
    const exec = vi.fn().mockImplementation(async () => storedUser);
    const select = vi.fn().mockReturnValue({ exec });
    findOne.mockReturnValue({ select });

    await service.register({
      email: 'person@example.com',
      password: 'correct horse battery',
    });
    if (storedUser) storedUser.role = 'admin';
    await expect(
      service.login({
        email: 'PERSON@example.com',
        password: 'correct horse battery',
      }),
    ).resolves.toMatchObject({ accessToken: 'signed-token' });
    expect(signAsync).toHaveBeenLastCalledWith({
      sub: userId.toString(),
      email: 'person@example.com',
      role: 'admin',
    });
    await expect(
      service.login({
        email: 'person@example.com',
        password: 'wrong password',
      }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('creates a demo admin only through the internal seeding method', async () => {
    const existingExec = vi.fn().mockResolvedValue(null);
    const existingSelect = vi.fn().mockReturnValue({ exec: existingExec });
    findOne.mockReturnValue({ select: existingSelect });
    create.mockResolvedValue({});

    await service.ensureDemoAdmin('demo.admin@example.com', 'DemoAdmin123!');

    expect(findOne).toHaveBeenCalledWith({
      email: 'demo.admin@example.com',
    });
    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({
        email: 'demo.admin@example.com',
        name: 'Demo Admin',
        role: 'admin',
      }),
    );
    expect(create.mock.calls[0][0].passwordHash).not.toBe('DemoAdmin123!');
  });
});
