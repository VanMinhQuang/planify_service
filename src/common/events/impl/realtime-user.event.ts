export class RealtimeUserEvent {
  constructor(
    public readonly userId: string,
    public readonly event: string,
    public readonly payload: unknown,
  ) {}
}
