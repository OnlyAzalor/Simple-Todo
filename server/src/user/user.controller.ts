import { Body, Controller, Post } from '@nestjs/common';
import { AuthResponse } from './user.service.js';
import { UserService } from './user.service.js';

@Controller('users')
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Post('register')
  register(@Body() input: unknown): Promise<AuthResponse> {
    return this.userService.register(input);
  }

  @Post('login')
  login(@Body() input: unknown): Promise<AuthResponse> {
    return this.userService.login(input);
  }
}
