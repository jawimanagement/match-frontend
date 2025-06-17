import { randomUUID } from "crypto";

export interface EventKontingenProps {
    name: string;
    // kontingenId: string;
    eventId: string;
    status: number;
}

export class EventKontingen {
    public readonly id: string;
    name: string;
    // kontingenId: string;
    eventId: string;
    status: number;

    constructor(props: EventKontingenProps, id?: string) {
        this.id = id || randomUUID();
        this.name = props.name;
        // this.kontingenId = props.kontingenId;
        this.eventId = props.eventId;
        this.status = props.status;
    }

    toJSON() {
        return {
            id: this.id,
            name: this.name,
            // kontingenId: this.kontingenId,
            eventId: this.eventId,
            status: this.status,
        }
    }
}