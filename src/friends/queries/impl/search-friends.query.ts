export class SearchFriendsQuery {
  constructor(
    public readonly userId: string,
    public readonly q: string,
  ) {}
}
