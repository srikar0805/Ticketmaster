const fetch = require('node-fetch');

// Config
const TOTAL_USERS_WAITING_ROOM = 50;
const TOTAL_USERS_BOOKING = 50;
const CONCURRENT_REQUESTS = 10;
const BASE_URL = 'http://localhost:3000';

const sleep = (ms) => new Promise(r => setTimeout(r, ms));

async function runWaitingRoomTest() {
    console.log(`\n--- Starting Waiting Room Test (${TOTAL_USERS_WAITING_ROOM} users) ---`);
    let completed = 0;

    // Simulate users joining
    const promises = [];
    for (let i = 0; i < TOTAL_USERS_WAITING_ROOM; i++) {
        const userId = 1000 + i;
        const p = (async () => {
            try {
                // Join Queue
                const joinRes = await fetch(`${BASE_URL}/queue/join`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ userId, eventId: 1 })
                });

                // Poll Status
                let status = 'waiting';
                while (status === 'waiting') {
                    await sleep(100); // Poll every 100ms
                    const statusRes = await fetch(`${BASE_URL}/queue/status?userId=${userId}&eventId=1`);
                    const data = await statusRes.json();
                    status = data.status;
                    if (status === 'allowed') {
                        // console.log(`User ${userId} got access token: ${data.accessToken}`);
                    }
                }
                completed++;
            } catch (e) {
                console.error(`User ${userId} failed:`, e.message);
            }
        })();
        promises.push(p);
        if (promises.length >= CONCURRENT_REQUESTS) {
            await Promise.race(promises); // Simple throttling
        }
    }

    await Promise.all(promises);
    console.log(`Waiting Room Test: ${completed}/${TOTAL_USERS_WAITING_ROOM} users got access tokens.`);
}

async function runBookingTest() {
    console.log(`\n--- Starting Optimistic Locking Booking Test (${TOTAL_USERS_BOOKING} users competing for ONE seat) ---`);
    let successCount = 0;
    let failCount = 0;

    const seatId = 1; // All users fight for seat 1

    const tasks = Array.from({ length: TOTAL_USERS_BOOKING }, (_, i) => {
        const userId = 2000 + i;
        return (async () => {
            try {
                const res = await fetch(`${BASE_URL}/book/optimistic`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ userId, seatId })
                });
                const data = await res.json();

                if (data.success) {
                    console.log(`[SUCCESS] User ${userId} booked the seat!`);
                    successCount++;
                } else {
                    console.log(`[FAIL] User ${userId} failed: ${data.error}`);
                    failCount++;
                }
            } catch (e) {
                console.error(`Request failed for ${userId}`, e.message);
            }
        })();
    });

    await Promise.all(tasks);
    console.log(`Booking Test Results: Success: ${successCount}, Failed (Correctly blocked): ${failCount}`);

    if (successCount === 1) {
        console.log("✅ TEST PASSED: Only 1 user managed to book the seat.");
    } else {
        console.log("❌ TEST FAILED: Multiple bookings or no bookings occurred.");
    }
}

async function main() {
    // Install node-fetch if missing (quick hack for script)
    try { require('node-fetch'); } catch (e) { console.log('Please install node-fetch: npm install node-fetch'); return; }

    await runWaitingRoomTest();
    await runBookingTest();
}

main();
