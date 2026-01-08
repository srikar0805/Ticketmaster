import { BookingService } from './BookingService';

export class EventService {
    static async getEvents() {
        // Reusing the pool from BookingService or importing directly from db
        const client = await BookingService.getPool().connect();
        try {
            const result = await client.query(
                `SELECT id, name, date, location, price, available_tickets 
                 FROM events 
                 ORDER BY date ASC`
            );

            if (!result) {
                return [];
            }

            // Map status based on available tickets for frontend
            const rows = result?.rows || [];
            return rows.map(event => ({
                ...event,
                status: event.available_tickets === 0 ? 'Sold Out' : (event.available_tickets < 10 ? 'Selling Fast' : 'On Sale')
            }));
        } finally {
            client.release();
        }
    }

    static async getEventById(id: number) {
        const client = await BookingService.getPool().connect();
        try {
            const result = await client.query(
                `SELECT id, name, date, location, price, available_tickets 
                 FROM events 
                 WHERE id = $1`,
                [id]
            );

            if (!result || !result.rows || result.rows.length === 0) {
                return null;
            }

            const event = result.rows[0];
            return {
                ...event,
                status: event.available_tickets === 0 ? 'Sold Out' : (event.available_tickets < 10 ? 'Selling Fast' : 'On Sale')
            };
        } finally {
            client.release();
        }
    }
}
