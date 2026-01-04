import axios from 'axios';

const api = axios.create({
    baseURL: '/api', // We will proxy this in Vite config
});

// Fetch all events
export const getEvents = async () => {
    const response = await api.get('/events');
    return response.data;
};

export const getSeats = async (eventId: number) => {
    const response = await api.get(`/events/${eventId}/seats`);
    return response.data;
};

export const bookSeat = async (userId: number, seatId: number) => {
    // Using optimistic locking endpoint
    const response = await api.post('/book/optimistic', { userId, seatId });
    return response.data;
};

export const bookSeatsBatch = async (userId: number, seatIds: number[]) => {
    const response = await api.post('/book/batch', { userId, seatIds });
    return response.data;
};

