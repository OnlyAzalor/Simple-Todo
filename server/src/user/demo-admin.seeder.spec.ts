import { ConfigService } from '@nestjs/config';
import { UserService } from './user.service.js';
import { DemoAdminSeeder } from './demo-admin.seeder.js';

describe('DemoAdminSeeder', () => {
  it('seeds only when enabled outside production', async () => {
    const configService = {
      get: vi.fn((key: string) => {
        const values: Record<string, string> = {
          DEMO_ADMIN_ENABLED: 'true',
          DEMO_ADMIN_EMAIL: 'demo.admin@example.com',
          DEMO_ADMIN_PASSWORD: 'DemoAdmin123!',
          NODE_ENV: 'development',
        };
        return values[key];
      }),
    } as unknown as ConfigService;
    const ensureDemoAdmin = vi.fn().mockResolvedValue(undefined);
    const seeder = new DemoAdminSeeder(configService, {
      ensureDemoAdmin,
    } as unknown as UserService);

    await seeder.onApplicationBootstrap();

    expect(ensureDemoAdmin).toHaveBeenCalledWith(
      'demo.admin@example.com',
      'DemoAdmin123!',
    );
  });

  it('never seeds in production even when explicitly enabled', async () => {
    const configService = {
      get: vi.fn((key: string) => {
        const values: Record<string, string> = {
          DEMO_ADMIN_ENABLED: 'true',
          NODE_ENV: 'production',
        };
        return values[key];
      }),
    } as unknown as ConfigService;
    const ensureDemoAdmin = vi.fn();
    const seeder = new DemoAdminSeeder(configService, {
      ensureDemoAdmin,
    } as unknown as UserService);

    await seeder.onApplicationBootstrap();

    expect(ensureDemoAdmin).not.toHaveBeenCalled();
  });
});
