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
      const storageBucket = this.config.get<string>('FIREBASE_STORAGE_BUCKET');

      if (!serviceAccountJson || !storageBucket) {
        this.logger.warn('Firebase admin is not configured');
        return;
      }

      admin.initializeApp({
        credential: admin.credential.cert(JSON.parse(serviceAccountJson)),
        storageBucket,
      });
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
