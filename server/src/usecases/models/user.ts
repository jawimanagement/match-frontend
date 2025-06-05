import bcrypt from 'bcrypt';
import { randomUUID } from 'crypto';
import jawiDB from '../../services/knexJawiDB';

export interface UserInput {
    email: string;
    name: string;
    password: string;
}

export interface User extends UserInput {
    id: number;
    created_at: Date;
    updated_at: Date;
}

// 🧪 Hook before insert
async function beforeInsert(data: UserInput): Promise<UserInput> {
    const hashedPassword = await bcrypt.hash(data.password, 10);
    return {
        ...data,
        password: hashedPassword,
    };
}

// ✅ Insert user with hooks
export async function insertUser(input: UserInput): Promise<User> {
    const data = await beforeInsert(input);

    const [user] = await jawiDB('users')
        .insert({ ...data, id: randomUUID() })
        .returning(['id', 'email', 'name', 'created_at', 'updated_at']);

    afterInsert(user); // optional hook
    return user;
}

// 🧪 Hook before update
async function beforeUpdate(data: Partial<UserInput>): Promise<Partial<UserInput>> {
    if (data.password) {
        data.password = await bcrypt.hash(data.password, 10);
    }
    return data;
}

// ✅ Update user with hooks
export async function updateUser(id: string, data: Partial<UserInput>): Promise<User | null> {
    const updateData = await beforeUpdate(data);

    const [user] = await jawiDB('users')
        .where({ id })
        .update(updateData)
        .returning(['id', 'email', 'name', 'created_at', 'updated_at']);

    afterUpdate(user); // optional hook
    return user;
}

// 🔄 After hooks (logging, events, etc.)
function afterInsert(user: User) {
    console.log('[AFTER INSERT]', user);
}

function afterUpdate(user: User) {
    console.log('[AFTER UPDATE]', user);
}
