import { initDb, pool } from '../db';

console.log('Initializing database...');
initDb()
    .then(async () => {
        console.log('Database schema initialized.');
        // Seed 10,000 users for load testing
        console.log('Seeding 10,000 users...');
        const client = await pool.connect();
        try {
            await client.query('BEGIN');
            // Batch insert to be faster
            // We can do it in chunks or one big query if not too big. 10k is fine for one transaction but maybe split up.
            // Let's do a loop.
            for (let i = 1; i <= 10000; i++) {
                await client.query('INSERT INTO users (email) VALUES ($1)', [`user${i}@example.com`]);
            }
            await client.query('COMMIT');
            console.log('10,000 users seeded.');
        } catch (e) {
            await client.query('ROLLBACK');
            throw e;
        } finally {
            client.release();
        }

        console.log('Database initialization complete.');
        process.exit(0);
    })
    .catch((err) => {
        console.error('Database initialization failed:', err);
        process.exit(1);
    });
