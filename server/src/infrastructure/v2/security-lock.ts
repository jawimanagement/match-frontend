// Serialize only authentication/account mutations in this one API process.
// Business CRUD remains concurrent through the bounded PostgreSQL pool.
class SecurityLock {
  private tail = Promise.resolve();
  /** Run identity mutations in arrival order and release the next caller even if this action fails. */
  async run<T>(work: () => Promise<T>): Promise<T> {
    const previous = this.tail;
    let release!: () => void;
    this.tail = new Promise<void>((resolve) => {
      release = resolve;
    });
    await previous;
    try {
      return await work();
    } finally {
      release();
    }
  }
}
export const sessionWrites = new SecurityLock();
