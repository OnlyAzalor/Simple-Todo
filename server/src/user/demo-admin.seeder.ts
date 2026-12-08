import { Injectable, OnApplicationBootstrap } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { UserService } from './user.service.js';

@Injectable()
export class DemoAdminSeeder implements OnApplicationBootstrap {
  constructor(
    private readonly configService: ConfigService,
    private readonly userService: UserService,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    const enabled =
      this.configService.get<string>('DEMO_ADMIN_ENABLED') === 'true';
    const nodeEnvironment =
      this.configService.get<string>('NODE_ENV') ?? process.env.NODE_ENV;

    if (!enabled || nodeEnvironment === 'production') {
      return;
    }

    const email = this.configService.get<string>('DEMO_ADMIN_EMAIL');
    const password = this.configService.get<string>('DEMO_ADMIN_PASSWORD');
    if (!email || !password) {
      throw new Error(
        'DEMO_ADMIN_EMAIL and DEMO_ADMIN_PASSWORD are required when demo admin seeding is enabled',
      );
    }

    await this.userService.ensureDemoAdmin(email, password);
  }
}
