export interface SaveDrawParams {
    groupID: string[];
    detail: {
        kategoriId: string;
        golonganId: string;
        genderId: string;
        eventId: string;
        kelasId?: string;
    };
}
