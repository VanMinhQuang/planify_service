import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as admin from 'firebase-admin';

@Injectable()
export class FirebaseAdminService {
  private readonly logger = new Logger(FirebaseAdminService.name);

  constructor(private readonly config: ConfigService) {
    if (admin.apps.length === 0) {
      const serviceAccountJson = this.config.get<string>(
        'FIREBASE_SERVICE_ACCOUNT_JSON',
      );

      if (!serviceAccountJson) {
        this.logger.warn('Firebase admin is not configured');
        return;
      }

      try {
        const serviceAccount = JSON.parse(serviceAccountJson);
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
}
