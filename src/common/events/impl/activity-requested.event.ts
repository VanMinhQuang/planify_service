export class ActivityRequestedEvent {
  constructor(
    public readonly planId: string,
    public readonly userId: string,
    public readonly action: string,
    public readonly targetTitle?: string,
  ) {}
}
