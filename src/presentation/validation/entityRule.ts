import type { Rule } from "antd/es/form";

type FieldSchema = {
    safeParse(value: unknown): { success: boolean; error?: { issues: readonly { message: string }[] } };
};

export function entityRule(schema: FieldSchema, convert: (value: unknown) => unknown = value => value): Rule {
    return {
        validator: async (_rule, value: unknown) => {
            const result = schema.safeParse(convert(value));
            if (!result.success) throw new Error(result.error?.issues[0]?.message ?? "Invalid value");
        },
    };
}
