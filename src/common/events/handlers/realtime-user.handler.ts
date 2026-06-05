import { EventsHandler, IEventHandler } from '@nestjs/cqrs';
import { RealtimeService } from '../../../realtime/realtime.service';
import { RealtimeUserEvent } from '../impl/realtime-user.event';

@EventsHandler(RealtimeUserEvent)
export class RealtimeUserHandler implements IEventHandler<RealtimeUserEvent> {
  constructor(private readonly realtime: RealtimeService) {}

  handle(event: RealtimeUserEvent) {
    this.realtime.emitToUser(event.userId, event.event, event.payload);
  }
}
