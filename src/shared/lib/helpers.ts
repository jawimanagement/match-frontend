import dayjs from "./dayjs";

export class V2GlobalHelper {
  formatQualification(value: string): string {
    return value.replace(/final/g, " final");
  }

  /** Format an API timestamp in milliseconds using the configured time zone. */
  unixToDateTime(timestampMs: number): string {
    return dayjs(timestampMs).tz().format("DD MMM YYYY HH:mm:ss");
  }

  formatDate(dateStr: string): string {
    return dayjs(dateStr).tz().format("DD MMM YYYY");
  }

  pick(obj: Record<string, unknown>, key: string): unknown {
    let value: unknown = obj;

    for (const segment of key.split(".")) {
      if (value === null || typeof value !== "object") return undefined;
      if (!Object.hasOwn(value, segment)) return undefined;

      value = (value as Record<string, unknown>)[segment];
    }

    return value;
  }
}
