export class DeleteTaskCommand {
  constructor(
    public readonly userId: string,
    public readonly planId: string,
    public readonly taskId: string,
  ) {}
}
