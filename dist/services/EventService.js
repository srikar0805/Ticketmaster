"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.EventService = void 0;
const BookingService_1 = require("./BookingService");
class EventService {
    static async getEvents() {
        // Reusing the pool from BookingService or importing directly from db
        const client = await BookingService_1.BookingService.getPool().connect();
        try {
            const result = await client.query(`SELECT id, name, date, location, price, status, available_tickets 
                 FROM events 
                 ORDER BY date ASC`);
            if (!result) {
                return [];
            }
            // Map status based on available tickets for frontend
            const rows = result?.rows || [];
            return rows.map(event => ({
                ...event,
                status: event.available_tickets === 0 ? 'Sold Out' : (event.available_tickets < 10 ? 'Selling Fast' : 'On Sale')
            }));
        }
        finally {
            client.release();
        }
    }
}
exports.EventService = EventService;
