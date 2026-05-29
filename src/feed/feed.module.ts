import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { FeedController } from './feed.controller';
import { ListFeedHandler } from './queries/handlers/list-feed.handler';

@Module({
  imports: [CqrsModule],
  controllers: [FeedController],
  providers: [ListFeedHandler],
})
export class FeedModule {}
