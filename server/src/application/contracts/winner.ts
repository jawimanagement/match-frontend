export /**
 * @todo filter medal results for the medals conversion logic
 */ interface OtherRulesProps {
    requiredCategories: {
        value: number;
        categories: string;
    };
    minimumAthletesContingent: number;
}
export interface MedalRulesFilterProps {
    queryString: string;
    convertMedalQuery: string;
    otherRules: OtherRulesProps;
}
