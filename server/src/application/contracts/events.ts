export type { SaveEventParams as EditEventParams } from "../../domain/entities";
export type ImportEventDataParams = {
    id: string;
    file: {
        content: string;
        size: number;
        extension: string;
    };
};
