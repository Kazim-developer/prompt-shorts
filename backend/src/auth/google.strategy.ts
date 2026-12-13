import { Injectable, ForbiddenException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy, type Profile } from 'passport-google-oauth20';

@Injectable()
export class GoogleStrategy extends PassportStrategy(Strategy, 'google') {
  constructor(configService: ConfigService) {
    super({
      clientID: configService.getOrThrow<string>('GOOGLE_CLIENT_ID'),
      clientSecret: configService.getOrThrow<string>('GOOGLE_CLIENT_SECRET'),
      callbackURL: configService.getOrThrow<string>('GOOGLE_CALLBACK_URL'),
      scope: ['email', 'profile'],
    });
  }

  validate(accessToken: string, refreshToken: string, profile: Profile) {
    const email = profile.emails?.[0]?.value;
    const emailVerified = profile._json.email_verified === true;

    if (!email) {
      throw new ForbiddenException(
        'Google account did not provide an email address',
      );
    }

    const name =
      profile.displayName?.trim() || profile.name?.givenName?.trim() || null;

    return {
      provider: 'google' as const,
      providerAccountId: profile.id,
      email: email.trim().toLowerCase(),
      name,
      emailVerified,
      accessToken,
      refreshToken: refreshToken || null,
    };
  }
}
