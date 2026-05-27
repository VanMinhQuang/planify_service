import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import * as admin from 'firebase-admin';
import { FirebaseAdminService } from '../common/firebase/firebase-admin.service';
import {
  SafeUser,
  safeUserSelect,
} from '../common/dto/user-response.dto';
import { PrismaService } from '../common/prisma/prisma.service';
import { AuthResponseDto } from './dto/auth-response.dto';

type TokenPair = {
  accessToken: string;
  refreshToken: string;
};

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
    private readonly firebase: FirebaseAdminService,
  ) {}

  async loginWithFirebase(idToken: string): Promise<AuthResponseDto> {
    if (!this.firebase.isConfigured()) {
      throw new UnauthorizedException('Firebase Auth is not configured');
    }

    const decoded = await admin.auth().verifyIdToken(idToken);
    const email = decoded.email ?? null;
    const phone = decoded.phone_number ?? null;
    const name =
      decoded.name ??
      email ??
      phone ??
      `Planify user ${decoded.uid.slice(0, 6)}`;
    const avatarUrl = decoded.picture ?? null;

    const user = await this.prisma.user.upsert({
      where: { firebaseUid: decoded.uid },
      update: {
        name,
        email,
        phone,
        avatarUrl,
        googleSub:
          decoded.firebase.sign_in_provider === 'google.com'
            ? decoded.uid
            : undefined,
      },
      create: {
        firebaseUid: decoded.uid,
        googleSub:
          decoded.firebase.sign_in_provider === 'google.com'
            ? decoded.uid
            : undefined,
        name,
        email,
        phone,
        avatarUrl,
        notificationPreferences: { create: {} },
      },
      select: safeUserSelect,
    });

    return this.createSession(user);
  }

  async registerWithPhonePassword(input: {
    phone: string;
    password: string;
    name?: string;
  }): Promise<AuthResponseDto> {
    const phone = this.normalizePhone(input.phone);
    const existing = await this.prisma.user.findUnique({ where: { phone } });
    if (existing) {
      throw new ConflictException('Phone number is already registered');
    }

    const user = await this.prisma.user.create({
      data: {
        phone,
        name: input.name?.trim() || phone,
        passwordHash: await bcrypt.hash(input.password, 10),
        notificationPreferences: { create: {} },
      },
      select: safeUserSelect,
    });

    return this.createSession(user);
  }

  async loginWithPhonePassword(input: {
    phone: string;
    password: string;
  }): Promise<AuthResponseDto> {
    const phone = this.normalizePhone(input.phone);
    const user = await this.prisma.user.findUnique({ where: { phone } });
    const isValid =
      user?.passwordHash &&
      (await bcrypt.compare(input.password, user.passwordHash));

    if (!user || !isValid) {
      throw new UnauthorizedException('Invalid phone or password');
    }

    const safeUser = await this.prisma.user.findUniqueOrThrow({
      where: { id: user.id },
      select: safeUserSelect,
    });

    return this.createSession(safeUser);
  }

  async refresh(refreshToken: string): Promise<AuthResponseDto> {
    try {
      const payload = this.jwtService.verify<{ sub: string; email?: string }>(
        refreshToken,
        { secret: this.config.get<string>('JWT_REFRESH_SECRET') },
      );
      const user = await this.prisma.user.findUniqueOrThrow({
        where: { id: payload.sub },
      });
      const isValid = user.refreshTokenHash
        ? await bcrypt.compare(refreshToken, user.refreshTokenHash)
        : false;

      if (!isValid) {
        throw new UnauthorizedException('Refresh token was revoked');
      }

      const safeUser = await this.prisma.user.findUniqueOrThrow({
        where: { id: user.id },
        select: safeUserSelect,
      });

      return this.createSession(safeUser);
    } catch {
      throw new UnauthorizedException('Invalid refresh token');
    }
  }

  async logout(userId: string) {
    await this.prisma.user.update({
      where: { id: userId },
      data: { refreshTokenHash: null },
    });
    return { ok: true };
  }

  private async createSession(user: SafeUser): Promise<AuthResponseDto> {
    const tokens = await this.issueTokens(user.id, user.email ?? undefined);
    await this.storeRefreshToken(user.id, tokens.refreshToken);
    return AuthResponseDto.from({
      user,
      ...tokens,
    });
  }

  private async issueTokens(
    userId: string,
    email?: string,
  ): Promise<TokenPair> {
    const payload = { sub: userId, email };
    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(payload, {
        secret: this.config.get<string>('JWT_ACCESS_SECRET'),
        expiresIn: '15m',
      }),
      this.jwtService.signAsync(payload, {
        secret: this.config.get<string>('JWT_REFRESH_SECRET'),
        expiresIn: '30d',
      }),
    ]);

    return { accessToken, refreshToken };
  }

  private async storeRefreshToken(userId: string, refreshToken: string) {
    await this.prisma.user.update({
      where: { id: userId },
      data: { refreshTokenHash: await bcrypt.hash(refreshToken, 10) },
    });
  }

  private normalizePhone(phone: string) {
    return phone.replace(/[^\d+]/g, '');
  }
}
