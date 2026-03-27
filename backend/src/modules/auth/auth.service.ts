import {
  Injectable,
  UnauthorizedException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { Landlord } from '../../entities/landlord.entity';
import { Tenant } from '../../entities/tenant.entity';
import { RegisterDto, LoginDto, ForgotPasswordDto, ResetPasswordDto } from './dto/auth.dto';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(Landlord) private landlordRepo: Repository<Landlord>,
    @InjectRepository(Tenant) private tenantRepo: Repository<Tenant>,
    private jwtService: JwtService,
    private config: ConfigService,
  ) {}

  private generateTokens(payload: object) {
    const access_token = this.jwtService.sign(payload, {
      secret: this.config.get('JWT_SECRET'),
      expiresIn: this.config.get('JWT_EXPIRES_IN') || '15m',
    });
    const refresh_token = this.jwtService.sign(payload, {
      secret: this.config.get('JWT_SECRET'),
      expiresIn: this.config.get('JWT_REFRESH_EXPIRES_IN') || '7d',
    });
    return { access_token, refresh_token };
  }

  async register(dto: RegisterDto) {
    const existing = await this.landlordRepo.findOne({ where: { email: dto.email } });
    if (existing) throw new ConflictException('Email already registered');

    const password_hash = await bcrypt.hash(dto.password, 12);
    const landlord = this.landlordRepo.create({
      email: dto.email,
      password_hash,
      full_name: dto.full_name,
      company_name: dto.company_name,
      phone: dto.phone,
    });
    await this.landlordRepo.save(landlord);

    const tokens = this.generateTokens({
      sub: landlord.id,
      email: landlord.email,
      role: 'landlord',
      landlord_id: landlord.id,
    });
    return { ...tokens, user: landlord };
  }

  async login(dto: LoginDto) {
    const landlord = await this.landlordRepo.findOne({ where: { email: dto.email } });
    if (!landlord) throw new UnauthorizedException('Invalid credentials');

    const valid = await bcrypt.compare(dto.password, landlord.password_hash);
    if (!valid) throw new UnauthorizedException('Invalid credentials');

    const tokens = this.generateTokens({
      sub: landlord.id,
      email: landlord.email,
      role: 'landlord',
      landlord_id: landlord.id,
    });
    return { ...tokens, user: landlord };
  }

  async tenantLogin(dto: LoginDto) {
    const tenant = await this.tenantRepo.findOne({ where: { email: dto.email } });
    if (!tenant) throw new UnauthorizedException('Invalid credentials');

    const valid = await bcrypt.compare(dto.password, tenant.password_hash);
    if (!valid) throw new UnauthorizedException('Invalid credentials');

    const tokens = this.generateTokens({
      sub: tenant.id,
      email: tenant.email,
      role: 'tenant',
      landlord_id: tenant.landlord_id,
    });
    return { ...tokens, user: tenant };
  }

  async refresh(refreshToken: string) {
    try {
      const payload = this.jwtService.verify(refreshToken, {
        secret: this.config.get('JWT_SECRET'),
      });
      const tokens = this.generateTokens({
        sub: payload.sub,
        email: payload.email,
        role: payload.role,
        landlord_id: payload.landlord_id,
      });
      return tokens;
    } catch {
      throw new UnauthorizedException('Invalid refresh token');
    }
  }

  async forgotPassword(dto: ForgotPasswordDto) {
    const landlord = await this.landlordRepo.findOne({ where: { email: dto.email } });
    if (!landlord) return { message: 'If the email exists, a reset link has been sent' };

    const token = this.jwtService.sign(
      { sub: landlord.id, type: 'reset' },
      { secret: this.config.get('JWT_SECRET'), expiresIn: '1h' },
    );

    const resetUrl = `${this.config.get('FRONTEND_URL')}/reset-password?token=${token}`;
    console.log(`Password reset link for ${dto.email}: ${resetUrl}`);

    return { message: 'If the email exists, a reset link has been sent' };
  }

  async resetPassword(dto: ResetPasswordDto) {
    try {
      const payload = this.jwtService.verify(dto.token, {
        secret: this.config.get('JWT_SECRET'),
      });
      if (payload.type !== 'reset') throw new BadRequestException('Invalid token');

      const password_hash = await bcrypt.hash(dto.password, 12);
      await this.landlordRepo.update(payload.sub, { password_hash });
      return { message: 'Password updated successfully' };
    } catch {
      throw new BadRequestException('Invalid or expired token');
    }
  }
}
