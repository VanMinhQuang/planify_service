import { Injectable } from '@nestjs/common';
import { Server } from 'socket.io';

@Injectable()
export class RealtimeService {
  private server?: Server;

  bindServer(server: Server) {
    this.server = server;
  }

  emitToPlan(planId: string, event: string, payload: unknown) {
    this.server?.to(`plan:${planId}`).emit(event, payload);
  }
}
