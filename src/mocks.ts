// Mocks for local testing when infrastructure is missing

// --- Mock Redis ---
const mockRedisData = new Map<string, string>();
export const mockRedis = {
    connect: async () => console.log('[MOCK] Redis connected'),
    get: async (key: string) => mockRedisData.get(key) || null,
    set: async (key: string, value: string, options?: any) => {
        // Simple mock of NX (Not Exists)
        if (options?.NX && mockRedisData.has(key)) return null;
        mockRedisData.set(key, value);
        return 'OK';
    },
    del: async (key: string) => mockRedisData.delete(key),
    isOpen: true
};

// --- Mock Postgres Pool ---
interface MockSeat { id: number; status: string; version: number; }
interface MockBooking { id: number; user_id: number; seat_id: number; status: string; }

// Initial Data
export const mockDbState = {
    seats: [] as MockSeat[],
    bookings: [] as MockBooking[],
    _reset: () => {
        mockDbState.seats = Array.from({ length: 100 }, (_, i) => ({
            id: i + 1,
            status: 'available',
            version: 0
        }));
        mockDbState.bookings = [];
    }
};
mockDbState._reset(); // Initialize

const debugQuery = (text: string, params: any[]) => {
    console.log('[MOCK DB] Query:', text, 'Params:', params);
};

export const mockPool = {
    connect: async () => ({
        query: async (text: string, params: any[] = []) => {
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
                const seat = mockDbState.seats.find(s => s.id === id);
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
                    const seatIndex = mockDbState.seats.findIndex(s => s.id === id && s.version === version);
                    if (seatIndex === -1) {
                        console.log('[MOCK DB] OptLock Failed. Current state:', mockDbState.seats.find(s => s.id === id));
                        return { rowCount: 0 }; // Optimistic lock failed
                    }

                    mockDbState.seats[seatIndex].status = 'booked';
                    mockDbState.seats[seatIndex].version += 1;
                    return { rowCount: 1, rows: [{ id }] };
                } else {
                    // Redis lock update (no version check)
                    const seatIndex = mockDbState.seats.findIndex(s => s.id === id);
                    if (seatIndex === -1) return { rowCount: 0 };
                    mockDbState.seats[seatIndex].status = 'booked';
                    return { rowCount: 1, rows: [{ id }] };
                }
            }

            // INSERT INTO bookings
            if (normalizedText.startsWith('INSERT INTO bookings')) {
                const [userId, seatId] = params;
                mockDbState.bookings.push({
                    id: mockDbState.bookings.length + 1,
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
    query: async (text: string, params?: any[]) => { return { rows: [] } } // Placeholder
};

// --- Mock Kafka ---
export const mockKafka = {
    producer: () => ({
        connect: async () => { },
        send: async (payload: any) => {
            const msgValue = JSON.parse(payload.messages[0].value);
            setTimeout(async () => {
                const token = `access_${msgValue.userId}_${msgValue.eventId}_MOCK`;
                await mockRedis.set(`queue:access:${msgValue.userId}:${msgValue.eventId}`, token);
            }, 100);
        }
    }),
    consumer: () => ({
        connect: async () => { },
        subscribe: async () => { },
        run: async () => { }
    })
};
