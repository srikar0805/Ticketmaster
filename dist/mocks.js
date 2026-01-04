"use strict";
// Mocks for local testing when infrastructure is missing
Object.defineProperty(exports, "__esModule", { value: true });
exports.mockKafka = exports.mockPool = exports.mockDbState = exports.mockRedis = void 0;
// --- Mock Redis ---
const mockRedisData = new Map();
exports.mockRedis = {
    connect: async () => console.log('[MOCK] Redis connected'),
    get: async (key) => mockRedisData.get(key) || null,
    set: async (key, value, options) => {
        // Simple mock of NX (Not Exists)
        if (options?.NX && mockRedisData.has(key))
            return null;
        mockRedisData.set(key, value);
        return 'OK';
    },
    del: async (key) => mockRedisData.delete(key),
    isOpen: true
};
// Initial Data
exports.mockDbState = {
    seats: [],
    bookings: [],
    _reset: () => {
        exports.mockDbState.seats = Array.from({ length: 100 }, (_, i) => ({
            id: i + 1,
            status: 'available',
            version: 0
        }));
        exports.mockDbState.bookings = [];
    }
};
exports.mockDbState._reset(); // Initialize
const debugQuery = (text, params) => {
    console.log('[MOCK DB] Query:', text, 'Params:', params);
};
exports.mockPool = {
    connect: async () => ({
        query: async (text, params = []) => {
            debugQuery(text, params);
            // Very basic SQL parser for our specific queries
            const normalizedText = text.trim().toUpperCase();
            // COMMIT/ROLLBACK/BEGIN
            if (normalizedText === 'BEGIN' || normalizedText === 'COMMIT' || normalizedText === 'ROLLBACK') {
                return;
            }
            // SELECT id, status, version FROM seats WHERE id = $1
            if (normalizedText.startsWith('SELECT') && text.includes('FROM seats')) {
                const id = params[0];
                const seat = exports.mockDbState.seats.find(s => s.id === id);
                console.log(`[MOCK DB] Looking for seat ${id} (Type: ${typeof id}). Found:`, seat ? 'Yes' : 'No');
                return { rows: seat ? [seat] : [] };
            }
            // UPDATE seats ... RETURNING id
            if (normalizedText.startsWith('UPDATE seats')) {
                const id = params[0]; // Assumes id is first param
                // Check if optimistic locking query: version = $2
                if (text.includes('version = version + 1')) {
                    const version = params[1];
                    console.log(`[MOCK DB] Attempting Optimistic Update. ID: ${id} (Type: ${typeof id}), Ver: ${version} (Type: ${typeof version})`);
                    const seatIndex = exports.mockDbState.seats.findIndex(s => s.id === id && s.version === version);
                    if (seatIndex === -1) {
                        console.log('[MOCK DB] OptLock Failed. Current state:', exports.mockDbState.seats.find(s => s.id === id));
                        return { rowCount: 0 }; // Optimistic lock failed
                    }
                    exports.mockDbState.seats[seatIndex].status = 'booked';
                    exports.mockDbState.seats[seatIndex].version += 1;
                    return { rowCount: 1, rows: [{ id }] };
                }
                else {
                    // Redis lock update (no version check)
                    const seatIndex = exports.mockDbState.seats.findIndex(s => s.id === id);
                    if (seatIndex === -1)
                        return { rowCount: 0 };
                    exports.mockDbState.seats[seatIndex].status = 'booked';
                    return { rowCount: 1, rows: [{ id }] };
                }
            }
            // INSERT INTO bookings
            if (normalizedText.startsWith('INSERT INTO bookings')) {
                const [userId, seatId] = params;
                exports.mockDbState.bookings.push({
                    id: exports.mockDbState.bookings.length + 1,
                    user_id: userId,
                    seat_id: seatId,
                    status: 'confirmed'
                });
                return { rowCount: 1 };
            }
            return { rows: [], rowCount: 0 };
        },
        release: () => { }
    }),
    query: async (text, params) => { return { rows: [] }; } // Placeholder
};
// --- Mock Kafka ---
exports.mockKafka = {
    producer: () => ({
        connect: async () => { },
        send: async (payload) => {
            const msgValue = JSON.parse(payload.messages[0].value);
            setTimeout(async () => {
                const token = `access_${msgValue.userId}_${msgValue.eventId}_MOCK`;
                await exports.mockRedis.set(`queue:access:${msgValue.userId}:${msgValue.eventId}`, token);
            }, 100);
        }
    }),
    consumer: () => ({
        connect: async () => { },
        subscribe: async () => { },
        run: async () => { }
    })
};
