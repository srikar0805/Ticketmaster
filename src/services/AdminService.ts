import { BookingService } from './BookingService';
import fs from 'fs';
import path from 'path';

export class AdminService {

    static async seedDatabase(reset: boolean = false) {
        const client = await BookingService.getPool().connect();

        try {
            console.log('Starting DB Seed...');

            if (reset) {
                console.log('Resetting tables...');
                // Order matters due to foreign keys
                await client.query('TRUNCATE bookings, seats, events, users RESTART IDENTITY CASCADE');
            }

            // 1. Run Schema (creates tables if missing, and inserts standard events/seats)
            // We assume the schema.sql contains the INSERT statements for events and seats as verified.
            const schemaPath = path.join(__dirname, '../db/schema.sql');
            const schemaSql = fs.readFileSync(schemaPath, 'utf8');

            await client.query('BEGIN');

            // Execute schema SQL (includes event/seat seeding)
            await client.query(schemaSql);

            console.log('Schema & Basic Data seeded.');

            // 2. Seed Users (10k) - only if we actually reset or if they are missing
            // Quick check if users exist
            const userCheck = await client.query('SELECT count(*) FROM users');

            const userCount = userCheck && userCheck.rows && userCheck.rows.length > 0
                ? parseInt(userCheck.rows[0].count)
                : 0;

            if (userCount < 10000) {
                console.log('Seeding 10,000 users...');
                // Batch insert for performance
                // Generating a big INSERT statement or using a loop.
                // Loop is safer for memory, but let's use a batch approach for speed if possible.
                // For simplicity and matching previous logic:
                for (let i = userCount + 1; i <= 10000; i++) {
                    await client.query('INSERT INTO users (email) VALUES ($1) ON CONFLICT DO NOTHING', [`user${i}@example.com`]);
                }
                console.log('Users seeded.');
            } else {
                console.log('Users already exist, skipping user seed.');
            }

            await client.query('COMMIT');
            return { success: true, message: 'Database seeded successfully' };

        } catch (error) {
            await client.query('ROLLBACK');
            console.error('Seeding failed:', error);
            throw error;
        } finally {
            client.release();
        }
    }
}
