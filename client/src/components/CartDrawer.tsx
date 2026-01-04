import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Trash2, ShoppingCart, CreditCard, Loader2 } from 'lucide-react';
import { useCartStore, useAuthStore } from '../store';
import { Button } from './ui/Button';
import { bookSeatsBatch } from '../api';
import { useMutation } from '@tanstack/react-query';

export const CartDrawer: React.FC = () => {
    const { items, isOpen, toggleCart, removeItem, clearCart } = useCartStore();
    const { user, setLoginModalOpen } = useAuthStore();

    const checkoutMutation = useMutation({
        mutationFn: async () => {
            const seatIds = items.map(i => i.seatId);
            const userId = user?.id || 1; // Fallback should not happen due to check
            await bookSeatsBatch(userId, seatIds);
        },
        onSuccess: () => {
            alert('Checkout Successful! Enjoy the show!');
            clearCart();
            toggleCart();
            window.location.reload();
        },
        onError: (error: any) => {
            alert(`Checkout Failed: ${error.response?.data?.error || error.message}`);
        }
    });

    const handleCheckout = () => {
        if (!user) {
            toggleCart(); // Close cart to show modal? Or keep open?
            // If we close cart, user might lose context. 
            // Better: Show login modal on top.
            setLoginModalOpen(true);
            return;
        }
        checkoutMutation.mutate();
    };

    const total = items.reduce((sum, item) => {
        const price = parseFloat(item.price.replace(/[^0-9.]/g, ''));
        return sum + price;
    }, 0);

    return (
        <AnimatePresence>
            {isOpen && (
                <>
                    {/* Backdrop */}
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={toggleCart}
                        className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[60]"
                    />

                    {/* Drawer */}
                    <motion.div
                        initial={{ x: '100%' }}
                        animate={{ x: 0 }}
                        exit={{ x: '100%' }}
                        transition={{ type: 'spring', damping: 20, stiffness: 300 }}
                        className="fixed right-0 top-0 h-full w-full max-w-md bg-background border-l border-border shadow-2xl z-[70] flex flex-col"
                    >
                        <div className="p-4 border-b border-border flex justify-between items-center bg-card">
                            <div className="flex items-center gap-2">
                                <ShoppingCart className="w-5 h-5 text-primary" />
                                <h2 className="text-xl font-bold">Your Cart ({items.length})</h2>
                            </div>
                            <Button variant="ghost" size="icon" onClick={toggleCart}>
                                <X className="w-5 h-5" />
                            </Button>
                        </div>

                        <div className="flex-1 overflow-y-auto p-4 space-y-4">
                            {items.length === 0 ? (
                                <div className="flex flex-col items-center justify-center h-full text-muted-foreground opacity-50">
                                    <ShoppingCart className="w-16 h-16 mb-4" />
                                    <p>Your cart is empty</p>
                                </div>
                            ) : (
                                items.map((item) => (
                                    <div key={item.seatId} className="bg-card border border-border rounded-lg p-4 flex justify-between items-center shadow-sm">
                                        <div>
                                            <h3 className="font-semibold text-sm">{item.eventTitle}</h3>
                                            <div className="text-xs text-muted-foreground mt-1">
                                                Row {item.row} • Seat {item.number}
                                            </div>
                                            <div className="text-primary font-bold mt-1">{item.price}</div>
                                        </div>
                                        <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive/80 hover:bg-destructive/10" onClick={() => removeItem(item.seatId)}>
                                            <Trash2 className="w-4 h-4" />
                                        </Button>
                                    </div>
                                ))
                            )}
                        </div>

                        {items.length > 0 && (
                            <div className="p-4 border-t border-border bg-card space-y-4">
                                <div className="flex justify-between items-center text-lg font-bold">
                                    <span>Total</span>
                                    <span>${total.toFixed(2)}</span>
                                </div>
                                <div className="grid grid-cols-2 gap-2">
                                    <Button variant="outline" onClick={clearCart}>Clear</Button>
                                    <Button
                                        className="w-full gap-2"
                                        onClick={handleCheckout}
                                        disabled={checkoutMutation.isPending}
                                    >
                                        {checkoutMutation.isPending ? <Loader2 className="animate-spin w-4 h-4" /> : <CreditCard className="w-4 h-4" />}
                                        {checkoutMutation.isPending ? 'Processing...' : (user ? 'Checkout' : 'Login to Checkout')}
                                    </Button>
                                </div>
                            </div>
                        )}
                    </motion.div>
                </>
            )}
        </AnimatePresence>
    );
};
