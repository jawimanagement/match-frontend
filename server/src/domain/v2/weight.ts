import type { WeightDomain } from "@musthida/scoring-entities";

export const weightDomain: WeightDomain = {
  /** Build a category label using the gender assigned to the weight. */
  formatCategory(weight) {
    const genderName = weight.gender === 1 ? "Male" : weight.gender === 2 ? "Female" : null;
    return [
      weight.category_info.name,
      genderName,
      weight.age_group_info.name,
      weight.weight_class_info?.name,
    ].filter(Boolean).join(" ");
  },
};
