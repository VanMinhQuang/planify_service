export class ListNotesQuery {
  constructor(
    public readonly userId: string,
    public readonly planId: string,
  ) {}
}
