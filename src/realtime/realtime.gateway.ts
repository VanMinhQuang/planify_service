import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayInit,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { MembershipService } from '../common/membership/membership.service';
import { RealtimeService } from './realtime.service';

type AuthenticatedSocket = Socket & {
  user?: { sub: string; email?: string };
};

@WebSocketGateway({
  cors: { origin: true, credentials: true },
})
export class RealtimeGateway
  implements OnGatewayInit, OnGatewayConnection
{
  @WebSocketServer()
  server!: Server;

  private readonly logger = new Logger(RealtimeGateway.name);

  constructor(
    private readonly realtime: RealtimeService,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
    private readonly membership: MembershipService,
  ) {}

  afterInit(server: Server) {
    this.realtime.bindServer(server);
  }

  handleConnection(client: AuthenticatedSocket) {
    const token =
      client.handshake.auth?.token ??
      client.handshake.headers.authorization?.replace('Bearer ', '');

    try {
      client.user = this.jwtService.verify<{ sub: string; email?: string }>(
        token,
        {
          secret: this.config.get<string>('JWT_ACCESS_SECRET'),
        },
      );
      void client.join(`user:${client.user.sub}`);
    } catch {
      this.logger.warn('Rejected unauthenticated websocket connection');
      client.disconnect(true);
    }
  }

  @SubscribeMessage('plan:join')
  async joinPlan(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() body: { planId: string },
  ) {
    if (!client.user) {
      client.disconnect(true);
      return;
    }

    await this.membership.ensureCanViewPlan(body.planId, client.user.sub);
    await client.join(`plan:${body.planId}`);
    return { ok: true };
  }

  @SubscribeMessage('plan:leave')
  async leavePlan(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() body: { planId: string },
  ) {
    await client.leave(`plan:${body.planId}`);
    return { ok: true };
  }
}
