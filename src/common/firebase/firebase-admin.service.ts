import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as admin from 'firebase-admin';
import { readFileSync } from 'fs';

@Injectable()
export class FirebaseAdminService {
  private readonly logger = new Logger(FirebaseAdminService.name);

  constructor(private readonly config: ConfigService) {
    if (admin.apps.length === 0) {
      const serviceAccountJson =
        this.config.get<string>('FIREBASE_SERVICE_ACCOUNT_JSON') ||
        this.readServiceAccountFile();

      if (!serviceAccountJson) {
        this.logger.warn('Firebase admin is not configured');
        return;
      }

      try {
        const serviceAccount = JSON.parse(serviceAccountJson);
        if (typeof serviceAccount.private_key === 'string') {
          serviceAccount.private_key = serviceAccount.private_key.replace(
            /\\n/g,
            '\n',
          );
        }

        if (!serviceAccount.private_key || !serviceAccount.client_email) {
          this.logger.warn('Firebase service account is incomplete');
          return;
        }

        admin.initializeApp({
          credential: admin.credential.cert(serviceAccount),
        });
      } catch (error) {
        this.logger.warn(
          `Firebase admin was not initialized: ${String(error)}`,
        );
      }
    }
  }

  messaging() {
    return admin.messaging();
  }

  bucket() {
    return admin.storage().bucket();
  }

  isConfigured() {
    return admin.apps.length > 0;
  }

  private readServiceAccountFile() {
    const serviceAccountPath = this.config.get<string>(
      'FIREBASE_SERVICE_ACCOUNT_PATH',
    );

    if (!serviceAccountPath) {
      return null;
    }

    try {
      return readFileSync(serviceAccountPath, 'utf8');
    } catch (error) {
      this.logger.warn(
        `Firebase service account file could not be read: ${String(error)}`,
      );
      return null;
    }
  }
}
