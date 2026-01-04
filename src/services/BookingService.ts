import { pool as realPool } from '../db';
import redisClient from './redis';
import { mockPool, mockRedis } from '../mocks';

const useMock = process.env.MOCK_MODE === 'true';

// Wrapper to switch between real and mock
const getPool = () => useMock ? mockPool : realPool;
const getRedis = () => useMock ? mockRedis : redisClient;

export class BookingService {

    static getPool() {
        return getPool();
    }

    static async getSeats(eventId: number) {
        const client = await getPool().connect();
        try {
            const result = await client.query(
                `SELECT id, row, number, status, version 
                 FROM seats 
                 WHERE event_id = $1 
                 ORDER BY row, number`,
                [eventId]
            );
            return result?.rows || [];
        } finally {
            client.release();
        }
    }

    /**
     * OPTIMISTIC LOCKING STRATEGY
     * Uses a 'version' column in the database to detect concurrent modifications.
     * If the version has changed since we read the record, the update fails.
     */
    static async bookSeatOptimistic(userId: number, seatId: number) {
        const client = await getPool().connect(); // Use wrapper
        const redis = getRedis(); // Use wrapper if needed anywhere else

        try {
            await client.query('BEGIN');

            // 1. Read the seat to get current version
            const seatRes = await client.query(
                'SELECT id, status, version FROM seats WHERE id = $1',
                [seatId]
            );

            if (!seatRes || !seatRes.rows || seatRes.rows.length === 0) {
                throw new Error('Seat not found');
            }

            const seat = seatRes.rows[0];

            if (seat.status !== 'available') {
                throw new Error('Seat is not available');
            }

            // 2. Attempt update with version check
            // We increment version and set status to booked ONLY if version matches what we read
            const updateRes = await client.query(
                `UPDATE seats 
                 SET status = 'booked', version = version + 1 
                 WHERE id = $1 AND version = $2
                 RETURNING id`,
                [seatId, seat.version]
            );

            if (!updateRes || updateRes.rowCount === 0) {
                // This means someone else modified the row between our SELECT and UPDATE
                throw new Error('Concurrent modification detected (Optimistic Lock Failure). Please retry.');
            }

            // 3. Create booking record
            await client.query(
                `INSERT INTO bookings (user_id, seat_id, status) VALUES ($1, $2, 'confirmed')`,
                [userId, seatId]
            );

            await client.query('COMMIT');
            return { success: true, message: 'Booking confirmed (Optimistic)' };

        } catch (error) {
            await client.query('ROLLBACK');
            throw error;
        } finally {
            client.release();
        }
    }

    /**
     * PESSIMISTIC LOCKING STRATEGY (REDIS)
     */
    static async bookSeatRedisLock(userId: number, seatId: number) {
        const redis = getRedis();
        const lockKey = `booking:lock:seat:${seatId}`;
        const lockValue = userId.toString();
        const lockTTL = 5;

        // 1. Try to acquire lock
        const acquired = await redis.set(lockKey, lockValue, {
            NX: true,
            EX: lockTTL
        });

        if (!acquired) {
            throw new Error('Could not acquire lock. Seat is being processed by another user.');
        }

        const client = await getPool().connect();

        try {
            await client.query('BEGIN');

            // 2. Standard DB check (no need for version check here because we have the lock)
            const seatRes = await client.query(
                'SELECT id, status FROM seats WHERE id = $1',
                [seatId]
            );

            if (!seatRes || !seatRes.rows || seatRes.rows.length === 0) {
                throw new Error('Seat not found');
            }

            if (seatRes.rows[0].status !== 'available') {
                throw new Error('Seat is already booked');
            }

            // 3. Update DB
            await client.query(
                `UPDATE seats SET status = 'booked' WHERE id = $1`,
                [seatId]
            );

            await client.query(
                `INSERT INTO bookings (user_id, seat_id, status) VALUES ($1, $2, 'confirmed')`,
                [userId, seatId]
            );

            await client.query('COMMIT');
            return { success: true, message: 'Booking confirmed (Redis Lock)' };

        } catch (error) {
            await client.query('ROLLBACK');
            throw error;
        } finally {
            client.release();
            // 4. Release lock
            const redis = getRedis();
            const currentLockValue = await redis.get(lockKey);
            if (currentLockValue === lockValue) {
                await redis.del(lockKey);
            }
        }
    }
    /**
     * BATCH BOOKING STRATEGY
     * Transactions ensure all seats are booked or none are.
     */
    static async bookSeatsBatch(userId: number, seatIds: number[]) {
        const client = await getPool().connect();

        try {
            await client.query('BEGIN');

            const bookedSeatIds = [];

            for (const seatId of seatIds) {
                // 1. Check and Lock (Optimistic approach per seat)
                const seatRes = await client.query(
                    'SELECT id, status, version FROM seats WHERE id = $1',
                    [seatId]
                );

                if (!seatRes || !seatRes.rows || !seatRes.rows.length) throw new Error(`Seat ${seatId} not found`);
                const seat = seatRes.rows[0];

                if (seat.status !== 'available') throw new Error(`Seat ${seatId} is no longer available`);

                // 2. Update
                const updateRes = await client.query(
                    `UPDATE seats 
                     SET status = 'booked', version = version + 1 
                     WHERE id = $1 AND version = $2
                     RETURNING id`,
                    [seatId, seat.version]
                );

                if (!updateRes || updateRes.rowCount === 0) {
                    throw new Error(`Failed to book seat ${seatId}. Please try again.`);
                }

                // 3. Create Booking
                await client.query(
                    `INSERT INTO bookings (user_id, seat_id, status) VALUES ($1, $2, 'confirmed')`,
                    [userId, seatId]
                );

                bookedSeatIds.push(seatId);
            }

            await client.query('COMMIT');
            return { success: true, message: 'All seats booked successfully', bookedSeatIds };

        } catch (error) {
            await client.query('ROLLBACK');
            throw error;
        } finally {
            client.release();
        }
    }
}
