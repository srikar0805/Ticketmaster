import { create } from 'zustand';

export interface CartItem {
    eventId: number;
    eventTitle: string;
    seatId: number;
    row: string;
    number: number;
    price: string;
}

interface CartStore {
    items: CartItem[];
    isOpen: boolean;
    addItem: (item: CartItem) => void;
    removeItem: (seatId: number) => void;
    clearCart: () => void;
    toggleCart: () => void;
    setOpen: (open: boolean) => void;
}

export const useCartStore = create<CartStore>((set) => ({
    items: [],
    isOpen: false,
    addItem: (item) => set((state) => {
        // Prevent duplicate seats
        if (state.items.some((i) => i.seatId === item.seatId)) return state;
        return { items: [...state.items, item], isOpen: true };
    }),
    removeItem: (seatId) => set((state) => ({
        items: state.items.filter((i) => i.seatId !== seatId)
    })),
    clearCart: () => set({ items: [] }),
    toggleCart: () => set((state) => ({ isOpen: !state.isOpen })),
    setOpen: (open) => set({ isOpen: open }),
}));

interface AuthStore {
    user: { id: number; name: string } | null;
    isLoginModalOpen: boolean;
    login: (name: string) => void;
    logout: () => void;
    setLoginModalOpen: (open: boolean) => void;
}

export const useAuthStore = create<AuthStore>((set) => ({
    user: null,
    isLoginModalOpen: false,
    login: (name) => set({ user: { id: 1, name } }),
    logout: () => set({ user: null }),
    setLoginModalOpen: (open) => set({ isLoginModalOpen: open }),
}));
