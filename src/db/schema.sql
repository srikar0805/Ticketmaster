-- Users Table
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Events Table
CREATE TABLE IF NOT EXISTS events (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    date TIMESTAMP WITH TIME ZONE NOT NULL,
    location VARCHAR(255) NOT NULL,
    price VARCHAR(50) NOT NULL,
    total_tickets INTEGER NOT NULL,
    available_tickets INTEGER NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Seats Table
-- version is used for optimistic locking
CREATE TABLE IF NOT EXISTS seats (
    id SERIAL PRIMARY KEY,
    event_id INTEGER REFERENCES events(id),
    row VARCHAR(10) NOT NULL,
    number INTEGER NOT NULL,
    status VARCHAR(20) DEFAULT 'available', -- available, booked, held
    version INTEGER DEFAULT 0,
    UNIQUE(event_id, row, number)
);

-- Bookings Table
CREATE TABLE IF NOT EXISTS bookings (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id),
    seat_id INTEGER REFERENCES seats(id),
    status VARCHAR(20) DEFAULT 'confirmed',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- SEED DATA
-- Insert 10 Real Events
INSERT INTO events (name, date, location, price, total_tickets, available_tickets) VALUES 
('Taylor Swift | The Eras Tour', '2026-03-15 19:30:00+00', 'SoFi Stadium, LA', '$250', 100, 100),
('The Weeknd | After Hours', '2026-04-20 20:00:00+00', 'Wembley Stadium, London', '$180', 100, 100),
('FIFA World Cup Final', '2026-07-19 18:00:00+00', 'MetLife Stadium, NJ', '$500', 100, 100),
('Beyoncé | Renaissance World Tour', '2026-05-10 19:00:00+00', 'Stade de France, Paris', '$300', 100, 100),
('Formula 1 Grand Prix', '2026-11-20 14:00:00+00', 'Las Vegas Strip Circuit', '$600', 100, 100),
('Coachella Valley Music Festival', '2026-04-12 12:00:00+00', 'Indio, California', '$450', 100, 100),
('Ed Sheeran | Mathematics Tour', '2026-06-05 19:00:00+00', 'MCG, Melbourne', '$150', 100, 100),
('NBA Finals Game 7', '2026-06-18 20:00:00+00', 'Madison Square Garden, NY', '$800', 100, 100),
('Tomorrowland 2026', '2026-07-25 12:00:00+00', 'Boom, Belgium', '$200', 100, 100),
('Coldplay | Music of the Spheres', '2026-09-12 19:30:00+00', 'River Plate, Buenos Aires', '$220', 100, 100);

-- Generate 100 seats for ALL 10 events
DO $$
DECLARE
    event_rec RECORD;
BEGIN
   FOR event_rec IN SELECT id FROM events LOOP
       FOR r IN 1..10 LOOP
          FOR s IN 1..10 LOOP
             INSERT INTO seats (event_id, row, number, status) VALUES (event_rec.id, 'Row' || r, s, 'available');
          END LOOP;
       END LOOP;
   END LOOP;
END $$;
