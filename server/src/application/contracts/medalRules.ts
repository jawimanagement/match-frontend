export interface MedalRulesProps {
    categories: string[];
    key: string;
    medalValue?: number;
    rulesValue?: string;
}
export interface SaveMedalRulesParams {
    eventId: string;
    rules: MedalRulesProps[];
}
