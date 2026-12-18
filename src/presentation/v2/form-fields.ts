import type { FieldSchema } from "@/application/v2/contracts";

/** Flatten schema unions, including nullable unions of numeric literals. */
function alternatives(field: FieldSchema): FieldSchema[] {
  const variants = field.anyOf ?? field.oneOf;
  return variants ? variants.flatMap(alternatives) : [field];
}

/** Resolve the input type and enum choices exposed by a write field. */
export function inputShape(field: FieldSchema) {
  const variants = alternatives(field);
  const actual = variants.find((item) => item.type !== "null") ?? field;
  const literalOptions = variants.flatMap((item) =>
    item.const === undefined ? [] : [item.const],
  );
  return {
    ...actual,
    choices:
      field.enum ??
      actual.enum ??
      (literalOptions.length ? literalOptions : undefined),
    nullable: variants.some((item) => item.type === "null"),
  };
}
