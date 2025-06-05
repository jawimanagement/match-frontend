import bcrypt from "bcrypt"
import { randomUUID } from "crypto";

export interface UserProps {
    name: string;
    email: string;
    password: string;
}

export class User {
    public readonly id: string;
    name: string;
    email: string;
    password: string;

    constructor(props: UserProps, id?: string) {
        this.id = id || randomUUID();
        this.name = props.name;
        this.email = props.email;
        this.password = props.password;
    }

    async hashPassword() {
        this.password = await bcrypt.hash(this.password, 10);
    }

    toJSON() {
        return {
            id: this.id,
            name: this.name,
            email: this.email,
        }
    }
}