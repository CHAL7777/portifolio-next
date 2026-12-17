/** The section changed since the editor loaded it (another tab, a push, a teammate). */
export class ConflictError extends Error {
  constructor(message = "This content changed since you opened it. Reload to get the latest version, then re-apply your edit.") {
    super(message);
    this.name = "ConflictError";
  }
}

/** A storage failure with a message that is safe and useful to show in the admin. */
export class StoreError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "StoreError";
  }
}
