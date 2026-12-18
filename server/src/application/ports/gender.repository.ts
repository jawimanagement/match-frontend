export interface GenderRepository {
    all(): Promise<{
        id: string;
        name: string;
    }[]>;
}
