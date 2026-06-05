import { EventsHandler, IEventHandler } from '@nestjs/cqrs';
import { RealtimeService } from '../../../realtime/realtime.service';
import { RealtimePlanEvent } from '../impl/realtime-plan.event';

@EventsHandler(RealtimePlanEvent)
export class RealtimePlanHandler implements IEventHandler<RealtimePlanEvent> {
  constructor(private readonly realtime: RealtimeService) {}

  handle(event: RealtimePlanEvent) {
    this.realtime.emitToPlan(event.planId, event.eventName, event.payload);
  }
}
