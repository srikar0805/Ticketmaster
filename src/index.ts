import express from 'express';
import dotenv from 'dotenv';
import { connectRedis } from './services/redis';

dotenv.config();

const app = express();
app.use(express.json());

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
import { BookingService } from './services/BookingService';

app.post('/book/optimistic', async (req, res) => {
    try {
        const { userId, seatId } = req.body;
        const result = await BookingService.bookSeatOptimistic(userId, seatId);
        res.json(result);
    } catch (error: any) {
        res.status(409).json({ error: error.message });
    }
});

app.post('/book/redis-lock', async (req, res) => {
    try {
        const { userId, seatId } = req.body;
        const result = await BookingService.bookSeatRedisLock(userId, seatId);
        res.json(result);
    } catch (error: any) {
        res.status(409).json({ error: error.message });
    }
});

app.post('/book/batch', async (req, res) => {
    try {
        const { userId, seatIds } = req.body;
        const result = await BookingService.bookSeatsBatch(userId, seatIds);
        res.json(result);
    } catch (error: any) {
        res.status(409).json({ error: error.message });
    }
});

// Import QueueService
import { QueueService } from './services/QueueService';

app.post('/queue/join', async (req, res) => {
    try {
        const { userId, eventId } = req.body;
        const result = await QueueService.joinQueue(userId, eventId);
        res.json(result);
    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
});

app.get('/queue/status', async (req, res) => {
    try {
        // In Express get request body is often ignored or not standard for GET, 
        // but for simplicity we assume client sends JSON or use query params.
        // Let's use query params for GET
        const userId = parseInt(req.query.userId as string);
        const eventId = parseInt(req.query.eventId as string);

        if (!userId || !eventId) {
            return res.status(400).json({ error: 'Missing userId or eventId' });
        }

        const result = await QueueService.checkStatus(userId, eventId);
        res.json(result);
    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
});

// Import EventService
import { EventService } from './services/EventService';

app.get('/events', async (req, res) => {
    try {
        const events = await EventService.getEvents();
        res.json(events);
    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
});

app.get('/events/:id', async (req, res) => {
    try {
        const id = parseInt(req.params.id);
        const event = await EventService.getEventById(id);

        if (!event) {
            return res.status(404).json({ error: 'Event not found' });
        }

        res.json(event);
    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
});

app.get('/events/:id/seats', async (req, res) => {
    try {
        const eventId = parseInt(req.params.id);
        const seats = await BookingService.getSeats(eventId);
        res.json(seats);
    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
});

import { AdminService } from './services/AdminService';

app.post('/admin/seed', async (req, res) => {
    try {
        const { reset } = req.body; // Expects JSON { "reset": true/false }

        // Run seed in background or await? 
        // 10k users might take a second, so awaiting is fine for now.
        const result = await AdminService.seedDatabase(reset === true);

        res.json(result);
    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
});

const startServer = async () => {
    try {
        if (process.env.MOCK_MODE === 'true') {
            console.log('--- STARTING IN MOCK MODE ---');
            console.log('Skipping real Redis/Kafka connections inside index.ts');
            // Ensure Mock QueueService is connected (it's a no-op but good for consistency)
            await QueueService.connect();
        } else {
            console.log('Attempting to connect to Redis...');
            // We catch error here so the server can start even if Redis fails (for demo purposes if infra is missing)
            try {
                await connectRedis();
                console.log('Redis connected');
            } catch (redisErr) {
                console.warn('Redis connection failed (is it running?):', redisErr);
            }

            console.log('Attempting to connect to Kafka...');
            try {
                await QueueService.connect();
            } catch (kafkaErr) {
                console.warn('Kafka connection failed (is it running?):', kafkaErr);
            }
        }

        app.listen(PORT, () => {
            console.log(`Server running on port ${PORT}`);
            console.log(`Test endpoint: http://localhost:${PORT}/`);
        });
    } catch (e) {
        console.error('Failed to start server:', e);
        process.exit(1);
    }
};

startServer();
