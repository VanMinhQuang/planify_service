export class RealtimePlanEvent {
  constructor(
    public readonly planId: string,
    public readonly eventName: string,
    public readonly payload: unknown,
  ) {}
}
