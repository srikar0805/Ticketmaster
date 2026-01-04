import React from 'react';
import { motion } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import { getSeats } from '../api';
import { Button } from './ui/Button';
import { Loader2 } from 'lucide-react';
import { useCartStore } from '../store';

interface Seat {
    id: number;
    row: string;
    number: number;
    status: 'available' | 'booked' | 'held' | 'reserved';
}

interface SeatMapProps {
    eventId: number;
    onClose: () => void;
    eventTitle?: string;
    eventPrice?: string;
}

export const SeatMap: React.FC<SeatMapProps> = ({ eventId, onClose, eventTitle = 'Event', eventPrice = '$0' }) => {
    const { addItem, removeItem, items } = useCartStore();

    // Poll for seat updates every 2 seconds for "real-time" feel
    const { data: seats, isLoading } = useQuery({
        queryKey: ['seats', eventId],
        queryFn: () => getSeats(eventId),
        refetchInterval: 2000,
    });

    const isInternalLoading = isLoading;

    const handleSeatClick = (seat: Seat) => {
        if (seat.status !== 'available') return;

        const isSelected = items.some(i => i.seatId === seat.id);

        if (isSelected) {
            removeItem(seat.id);
        } else {
            addItem({
                eventId,
                eventTitle,
                seatId: seat.id,
                row: seat.row,
                number: seat.number,
                price: eventPrice
            });
        }
    };

    if (isInternalLoading) {
        return <div className="flex justify-center p-10"><Loader2 className="animate-spin" /></div>;
    }

    // Group seats by row
    const rows: Record<string, Seat[]> = {};
    seats?.forEach((seat: Seat) => {
        if (!rows[seat.row]) rows[seat.row] = [];
        rows[seat.row].push(seat);
    });

    const selectedCount = items.filter(i => i.eventId === eventId).length;

    return (
        <div className="flex flex-col h-full bg-background/50">
            <div className="flex-1 overflow-auto p-4 bg-muted/10 rounded-xl m-2 border border-white/10 relative">
                {/* Screen Glow */}
                <div className="absolute top-0 left-1/2 -translate-x-1/2 w-3/4 h-24 bg-primary/20 blur-[60px] rounded-full pointer-events-none"></div>

                <div className="flex flex-col gap-3 min-w-[600px] items-center pt-8">
                    {/* Stage */}
                    <div className="w-2/3 h-4 bg-gradient-to-r from-transparent via-primary/50 to-transparent mb-12 relative flex justify-center">
                        <div className="absolute -top-4 text-xs tracking-[0.5em] uppercase text-primary/60 font-semibold">Screen</div>
                        <div className="absolute top-0 w-full h-12 bg-primary/10 blur-xl -z-10 transform perspective-500 rotate-x-12"></div>
                    </div>

                    {Object.entries(rows).sort(([a], [b]) => a.localeCompare(b)).map(([rowName, rowSeats]) => (
                        <div key={rowName} className="flex gap-2 justify-center items-center">
                            <span className="w-6 text-xs text-gray-500 font-mono text-right mr-4">{rowName}</span>
                            {rowSeats.sort((a, b) => a.number - b.number).map((seat) => {
                                const isSelected = items.some(i => i.seatId === seat.id);
                                const isAvailable = seat.status === 'available';

                                return (
                                    <motion.button
                                        key={seat.id}
                                        whileHover={isAvailable ? { scale: 1.2, zIndex: 10 } : {}}
                                        whileTap={isAvailable ? { scale: 0.9 } : {}}
                                        onClick={() => handleSeatClick(seat)}
                                        className={`
                      w-8 h-8 rounded-t-sm rounded-b-lg text-[10px] flex items-center justify-center transition-all duration-300 relative
                      ${seat.status === 'booked' ? 'bg-gray-800 text-gray-600 cursor-not-allowed opacity-50' : ''}
                      ${seat.status === 'available' && !isSelected ? 'bg-gray-700 hover:bg-primary hover:text-white hover:shadow-[0_0_15px_rgba(250,116,22,0.6)] text-gray-300 cursor-pointer' : ''}
                      ${isSelected ? 'bg-primary text-white shadow-[0_0_15px_rgba(250,116,22,0.8)] z-10 scale-110' : ''}
                    `}
                                        disabled={!isAvailable}
                                        title={`Row ${seat.row}, Seat ${seat.number}`}
                                    >
                                        <span className="font-bold">{seat.number}</span>
                                    </motion.button>
                                );
                            })}
                        </div>
                    ))}
                </div>
            </div>

            <div className="p-4 border-t border-white/10 flex justify-between items-center bg-card/50 backdrop-blur-md z-10">
                <div>
                    <div className="text-sm text-gray-400">
                        {selectedCount > 0 ? (
                            <span className="text-white">Selected <span className="font-bold text-primary">{selectedCount}</span> seats</span>
                        ) : 'Select seats to proceed'}
                    </div>
                </div>
                <div className="flex gap-4">
                    <Button variant="ghost" onClick={onClose} className="hover:bg-white/10">Back</Button>
                    <Button
                        className="bg-white text-black hover:bg-gray-200 font-bold px-8"
                        onClick={onClose} // Just close, regular flow is via cart
                    >
                        Review Cart
                    </Button>
                </div>
            </div>
        </div>
    );
};
