"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// @ts-ignore
const node_fetch_1 = __importDefault(require("node-fetch"));
const db_1 = require("../db");
const API_URL = 'http://localhost:3000';
const TOTAL_USERS = 10000;
// We target the first 100 seats (IDs 1-100)
// This guarantees high contention: 10k users fighting for 100 seats.
// Each user picks a random seat from 1-100.
// Alternatively, to force *extreme* contention, we could have everyone fight for seat #1, but let's do random 1-100.
const TOTAL_SEATS = 100;
async function runLoadTest() {
    console.log(`Starting load test with ${TOTAL_USERS} users targeting ${TOTAL_SEATS} seats...`);
    // Create 10k requests
    // We start them all "simultaneously" via Promise.all
    // Because Node is single threaded, this just queues them up in the event loop quickly.
    // For true parallel load testing, use 'k6' or 'artillery', but for this demo script, this is sufficient to trigger race conditions.
    const requests = [];
    for (let i = 0; i < TOTAL_USERS; i++) {
        const userId = i + 1;
        // Random seat between 1 and 100
        const seatId = Math.floor(Math.random() * TOTAL_SEATS) + 1;
        requests.push(bookSeat(userId, seatId));
    }
    const startTime = Date.now();
    const results = await Promise.all(requests);
    const endTime = Date.now();
    const successCount = results.filter(r => r.success).length;
    const failCount = results.filter(r => !r.success).length;
    console.log(`\n--- Load Test Results ---`);
    console.log(`Total Requests: ${TOTAL_USERS}`);
    console.log(`Success: ${successCount}`);
    console.log(`Failed: ${failCount}`);
    console.log(`Duration: ${(endTime - startTime) / 1000} seconds`);
    // Verify DB integrity
    const seatRes = await db_1.pool.query('SELECT COUNT(*) FROM seats WHERE status = \'booked\'');
    const bookingRes = await db_1.pool.query('SELECT COUNT(*) FROM bookings');
    // Check for double bookings (same seat booked > 1 time)
    // We can check bookings where seat_id appears > 1
    const doubleBookingRes = await db_1.pool.query(`
        SELECT seat_id, COUNT(*) 
        FROM bookings 
        GROUP BY seat_id 
        HAVING COUNT(*) > 1
    `);
    console.log(`\n--- Database Verification ---`);
    console.log(`Seats marked as booked: ${seatRes.rows[0].count}`);
    console.log(`Total Booking records: ${bookingRes.rows[0].count}`);
    const doubleBookingsCount = doubleBookingRes.rowCount ?? 0;
    console.log(`Double Bookings: ${doubleBookingsCount}`);
    if (doubleBookingsCount > 0) {
        console.error('CRITICAL FAILURE: Double bookings detected!');
        console.table(doubleBookingRes.rows);
    }
    else {
        console.log('SUCCESS: No double bookings detected.');
    }
    // Checking if we oversold
    if (parseInt(seatRes.rows[0].count) > TOTAL_SEATS) {
        console.error('CRITICAL FAILURE: Seats booked exceeds total seats!');
    }
    process.exit(0);
}
async function bookSeat(userId, seatId) {
    try {
        const res = await (0, node_fetch_1.default)(`${API_URL}/book/optimistic`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userId, seatId })
        });
        if (res.status === 200) {
            return { success: true };
        }
        else {
            // Log first failure cause
            if (Math.random() < 0.001) { // sample logging
                const txt = await res.text();
                console.error(`Failed: ${res.status} ${res.statusText} - ${txt}`);
            }
            return { success: false };
        }
    }
    catch (e) {
        // Network error
        console.error('Network Error:', e);
        return { success: false };
    }
}
runLoadTest();
