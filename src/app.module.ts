import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { ActivityModule } from './activity/activity.module';
import { AuthModule } from './auth/auth.module';
import { CommentsModule } from './comments/comments.module';
import { DomainEventsModule } from './common/events/domain-events.module';
import { FirebaseModule } from './common/firebase/firebase.module';
import { RequestLoggerMiddleware } from './common/middleware/request-logger.middleware';
import { MembershipModule } from './common/membership/membership.module';
import { PrismaModule } from './common/prisma/prisma.module';
import { FeedModule } from './feed/feed.module';
import { FriendsModule } from './friends/friends.module';
import { InvitesModule } from './invites/invites.module';
import { LikesModule } from './likes/likes.module';
import { MembersModule } from './members/members.module';
import { NotesModule } from './notes/notes.module';
import { NotificationsModule } from './notifications/notifications.module';
import { PlansModule } from './plans/plans.module';
import { RealtimeModule } from './realtime/realtime.module';
import { TasksModule } from './tasks/tasks.module';
import { UploadsModule } from './uploads/uploads.module';
import { UsersModule } from './users/users.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ScheduleModule.forRoot(),
    PrismaModule,
    DomainEventsModule,
    FirebaseModule,
    MembershipModule,
    RealtimeModule,
    AuthModule,
    UsersModule,
    PlansModule,
    FeedModule,
    FriendsModule,
    TasksModule,
    NotesModule,
    MembersModule,
    InvitesModule,
    CommentsModule,
    LikesModule,
    ActivityModule,
    NotificationsModule,
    UploadsModule,
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(RequestLoggerMiddleware).forRoutes('*');
  }
}
