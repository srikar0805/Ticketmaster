"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const dotenv_1 = __importDefault(require("dotenv"));
const redis_1 = require("./services/redis");
dotenv_1.default.config();
const app = (0, express_1.default)();
app.use(express_1.default.json());
const PORT = process.env.PORT || 3000;
app.get('/', (req, res) => {
    res.send({ status: 'ok', message: 'Ticketmaster Clone API is running' });
});
app.get('/health', (req, res) => {
    res.json({ status: 'healthy', timestamp: new Date() });
});
// Import BookingService (this assumes you will have the import at top of file, 
// I will use replace_file_content separately for imports if needed or just use require inline for simplicity in this edit block 
// or I can assume user will auto-fix imports. I'll add the import in a 2nd tool call or just put the import here if I can match the top of file?
// Actually, let's just add the routes here and add the import in the next tool call for safety.)
// Temporary routes for testing (Usually these would be in a controller/router file)
const BookingService_1 = require("./services/BookingService");
app.post('/book/optimistic', async (req, res) => {
    try {
        const { userId, seatId } = req.body;
        const result = await BookingService_1.BookingService.bookSeatOptimistic(userId, seatId);
        res.json(result);
    }
    catch (error) {
        res.status(409).json({ error: error.message });
    }
});
app.post('/book/redis-lock', async (req, res) => {
    try {
        const { userId, seatId } = req.body;
        const result = await BookingService_1.BookingService.bookSeatRedisLock(userId, seatId);
        res.json(result);
    }
    catch (error) {
        res.status(409).json({ error: error.message });
    }
});
// Import QueueService
const QueueService_1 = require("./services/QueueService");
app.post('/queue/join', async (req, res) => {
    try {
        const { userId, eventId } = req.body;
        const result = await QueueService_1.QueueService.joinQueue(userId, eventId);
        res.json(result);
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});
app.get('/queue/status', async (req, res) => {
    try {
        // In Express get request body is often ignored or not standard for GET, 
        // but for simplicity we assume client sends JSON or use query params.
        // Let's use query params for GET
        const userId = parseInt(req.query.userId);
        const eventId = parseInt(req.query.eventId);
        if (!userId || !eventId) {
            return res.status(400).json({ error: 'Missing userId or eventId' });
        }
        const result = await QueueService_1.QueueService.checkStatus(userId, eventId);
        res.json(result);
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});
// Import EventService
const EventService_1 = require("./services/EventService");
app.get('/events', async (req, res) => {
    try {
        const events = await EventService_1.EventService.getEvents();
        res.json(events);
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});
app.get('/events/:id/seats', async (req, res) => {
    try {
        const eventId = parseInt(req.params.id);
        const seats = await BookingService_1.BookingService.getSeats(eventId);
        res.json(seats);
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
});
const startServer = async () => {
    try {
        if (process.env.MOCK_MODE === 'true') {
            console.log('--- STARTING IN MOCK MODE ---');
            console.log('Skipping real Redis/Kafka connections inside index.ts');
            // Ensure Mock QueueService is connected (it's a no-op but good for consistency)
            await QueueService_1.QueueService.connect();
        }
        else {
            console.log('Attempting to connect to Redis...');
            // We catch error here so the server can start even if Redis fails (for demo purposes if infra is missing)
            try {
                await (0, redis_1.connectRedis)();
                console.log('Redis connected');
            }
            catch (redisErr) {
                console.warn('Redis connection failed (is it running?):', redisErr);
            }
            console.log('Attempting to connect to Kafka...');
            try {
                await QueueService_1.QueueService.connect();
            }
            catch (kafkaErr) {
                console.warn('Kafka connection failed (is it running?):', kafkaErr);
            }
        }
        app.listen(PORT, () => {
            console.log(`Server running on port ${PORT}`);
            console.log(`Test endpoint: http://localhost:${PORT}/`);
        });
    }
    catch (e) {
        console.error('Failed to start server:', e);
        process.exit(1);
    }
};
startServer();
