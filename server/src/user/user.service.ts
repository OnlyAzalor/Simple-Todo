import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { JwtService } from '@nestjs/jwt';
import { Model } from 'mongoose';
import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { User, UserRole } from './schemas/user.schema.js';

interface UserCredentials {
  email: string;
  password: string;
}

interface RegistrationInput extends UserCredentials {
  name?: string;
}

export interface PublicUser {
  id: string;
  email: string;
  name?: string;
  role: UserRole;
}

export interface AuthResponse {
  accessToken: string;
  user: PublicUser;
}

@Injectable()
export class UserService {
  constructor(
    @InjectModel(User.name)
    private readonly userModel: Model<User>,
    private readonly jwtService: JwtService,
  ) {}

  async register(input: unknown): Promise<AuthResponse> {
    const registration = this.parseRegistration(input);
    const passwordHash = await this.hashPassword(registration.password);

    try {
      const user = await this.userModel.create({
        email: registration.email,
        ...(registration.name ? { name: registration.name } : {}),
        passwordHash,
      });

      return this.createSession(user);
    } catch (error: unknown) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        error.code === 11000
      ) {
        throw new ConflictException(
          'An account with this email already exists',
        );
      }

      throw error;
    }
  }

  async login(input: unknown): Promise<AuthResponse> {
    const credentials = this.parseCredentials(input);
    const user = await this.userModel
      .findOne({ email: credentials.email })
      .select('+passwordHash')
      .exec();

    if (
      !user ||
      !(await this.verifyPassword(credentials.password, user.passwordHash))
    ) {
      throw new UnauthorizedException('Invalid email or password');
    }

    return this.createSession(user);
  }

  async ensureDemoAdmin(email: string, password: string): Promise<void> {
    const registration = this.parseRegistration({
      email,
      password,
      name: 'Demo Admin',
    });
    const existingUser = await this.userModel
      .findOne({ email: registration.email })
      .select('role')
      .exec();

    if (existingUser) {
      if (existingUser.role !== 'admin') {
        throw new ConflictException(
          'Demo admin email already belongs to a non-admin account',
        );
      }
      return;
    }

    const passwordHash = await this.hashPassword(registration.password);
    await this.userModel.create({
      email: registration.email,
      name: registration.name,
      passwordHash,
      role: 'admin',
    });
  }

  private parseRegistration(input: unknown): RegistrationInput {
    const data = this.asRecord(input);
    const credentials = this.parseCredentials(data);

    if (
      typeof data.password !== 'string' ||
      data.password.length < 8 ||
      data.password.length > 128
    ) {
      throw new BadRequestException(
        'Password must be between 8 and 128 characters',
      );
    }
    if (
      data.name !== undefined &&
      (typeof data.name !== 'string' ||
        data.name.trim().length === 0 ||
        data.name.trim().length > 80)
    ) {
      throw new BadRequestException('Name must be between 1 and 80 characters');
    }

    return {
      ...credentials,
      ...(typeof data.name === 'string' ? { name: data.name.trim() } : {}),
    };
  }

  private parseCredentials(input: unknown): UserCredentials {
    const data = this.asRecord(input);
    const email =
      typeof data.email === 'string' ? data.email.trim().toLowerCase() : '';
    const password = typeof data.password === 'string' ? data.password : '';

    if (
      email.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      !password ||
      password.length > 128
    ) {
      throw new BadRequestException('A valid email and password are required');
    }

    return { email, password };
  }

  private asRecord(input: unknown): Record<string, unknown> {
    if (!input || typeof input !== 'object' || Array.isArray(input)) {
      throw new BadRequestException('A JSON object is required');
    }

    return input as Record<string, unknown>;
  }

  private async hashPassword(password: string): Promise<string> {
    const salt = randomBytes(16);
    const hash = await this.deriveKey(password, salt, 64);
    return `${salt.toString('hex')}:${hash.toString('hex')}`;
  }

  private async verifyPassword(
    password: string,
    passwordHash: string,
  ): Promise<boolean> {
    const [saltHex, hashHex] = passwordHash.split(':');
    if (!saltHex || !hashHex || !/^[\da-f]+$/i.test(saltHex + hashHex)) {
      return false;
    }

    const salt = Buffer.from(saltHex, 'hex');
    const expectedHash = Buffer.from(hashHex, 'hex');
    if (salt.length !== 16 || expectedHash.length !== 64) {
      return false;
    }

    const actualHash = await this.deriveKey(
      password,
      salt,
      expectedHash.length,
    );
    return timingSafeEqual(actualHash, expectedHash);
  }

  private deriveKey(
    password: string,
    salt: Buffer,
    keyLength: number,
  ): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      scrypt(password, salt, keyLength, (error, derivedKey) => {
        if (error) {
          reject(error);
          return;
        }

        resolve(derivedKey);
      });
    });
  }

  private async createSession(user: User): Promise<AuthResponse> {
    const publicUser: PublicUser = {
      id: user._id.toString(),
      email: user.email,
      ...(user.name ? { name: user.name } : {}),
      role: user.role,
    };
    const accessToken = await this.jwtService.signAsync({
      sub: publicUser.id,
      email: publicUser.email,
      role: publicUser.role,
    });

    return { accessToken, user: publicUser };
  }
}
