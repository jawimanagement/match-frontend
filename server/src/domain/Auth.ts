import bcrypt from "bcrypt"
import jawiDB from "../services/knexJawiDB";

export interface AuthProps {
    username: string;
    password: string;
}

export class Auth {
    username: string;
    password: string;

    constructor(props: AuthProps) {
        this.username = props.username;
        this.password = props.password;
    }

    async hashPassword() {
        this.password = await bcrypt.hash(this.password, 10);
    }

    async matchPassword(hashedPassword: string): Promise<boolean> {
        const normalizedHash = hashedPassword.replace(/^\$2y\$/, '$2a$');
        const result = await bcrypt.compare(this.password, normalizedHash);
        return result;
    }

    async getByUsername() {
        const result = await jawiDB("user").select("name", "password", "email", "id", "role_id").where({ "username": this.username }).orWhere({ "email": this.username }).first();
        if (!result) throw new Error("Invalid credentials");
        return result as { name: string, password: string, email: string, id: string, role_id: string };
    }
}