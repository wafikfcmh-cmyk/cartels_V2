export type MongoConnectionState =
  | { status: "loading" }
  | { status: "ok" }
  | { status: "error"; message: string };

export let mongoState: MongoConnectionState = { status: "loading" };

export function setMongoState(next: MongoConnectionState): void {
  mongoState = next;
}
