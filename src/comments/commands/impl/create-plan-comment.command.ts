export class CreatePlanCommentCommand {
  constructor(
    public readonly userId: string,
    public readonly planId: string,
    public readonly content: string,
    public readonly parentCommentId?: string,
  ) {}
}
