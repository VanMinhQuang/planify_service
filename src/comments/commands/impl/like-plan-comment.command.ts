export class LikePlanCommentCommand {
  constructor(
    public readonly userId: string,
    public readonly planId: string,
    public readonly commentId: string,
  ) {}
}
