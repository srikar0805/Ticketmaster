"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.QueueService = void 0;
const kafkajs_1 = require("kafkajs");
const redis_1 = __importDefault(require("./redis"));
const mocks_1 = require("../mocks");
const useMock = process.env.MOCK_MODE === 'true';
const getRedis = () => useMock ? mocks_1.mockRedis : redis_1.default;
// @ts-ignore
const kafka = useMock ? mocks_1.mockKafka : new kafkajs_1.Kafka({
    clientId: 'ticketmaster-clone',
    brokers: [process.env.KAFKA_BROKER || 'localhost:9092']
});
const producer = kafka.producer();
// @ts-ignore
const consumer = kafka.consumer({ groupId: 'waiting-room-group' });
class QueueService {
    static async connect() {
        try {
            await producer.connect();
            await consumer.connect();
            // @ts-ignore
            await consumer.subscribe({ topic: 'waiting-room', fromBeginning: true });
            // Start processing queue in background
            QueueService.startConsumer();
            console.log('Kafka Queue connected');
        }
        catch (err) {
            console.error('Kafka connection failed', err);
        }
    }
    static async joinQueue(userId, eventId) {
        // Send user to Kafka 'waiting-room' topic
        await producer.send({
            topic: 'waiting-room',
            messages: [
                { value: JSON.stringify({ userId, eventId, timestamp: Date.now() }) }
            ],
        });
        return { message: 'Added to queue. Please poll /status to check for access token.' };
    }
    static async startConsumer() {
        await consumer.run({
            eachMessage: async ({ topic, partition, message }) => {
                if (!message.value)
                    return;
                const data = JSON.parse(message.value.toString());
                const { userId, eventId } = data;
                console.log(`Processing queue item for User ${userId}, Event ${eventId}`);
                // Simulate "processing" or rate limiting logic here
                // e.g., only allow 100 users per minute. 
                // For now, we just grant access immediately after processing.
                // Generate Access Token (simple UUID or random string)
                const accessToken = `access_${userId}_${eventId}_${Date.now()}`;
                // Store in Redis with TTL (e.g., 5 minutes to book)
                // key: queue:access:{userId}:{eventId}
                const redis = getRedis();
                // @ts-ignore
                await redis.set(`queue:access:${userId}:${eventId}`, accessToken, {
                    EX: 300 // 5 minutes
                });
                console.log(`Access granted for User ${userId}`);
            },
        });
    }
    static async checkStatus(userId, eventId) {
        const redis = getRedis();
        const accessToken = await redis.get(`queue:access:${userId}:${eventId}`);
        if (accessToken) {
            return { status: 'allowed', accessToken };
        }
        return { status: 'waiting' };
    }
}
exports.QueueService = QueueService;
