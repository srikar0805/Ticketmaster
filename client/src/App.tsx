import { useState, useEffect } from 'react';
import { X, ShoppingCart, User, LogOut, ChevronDown, Search } from 'lucide-react';
import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query';
import { Button } from './components/ui/Button';

import { Badge } from './components/ui/Badge';
import { SeatMap } from './components/SeatMap';
import { AnimatePresence, motion } from 'framer-motion';
import { CartDrawer } from './components/CartDrawer';
import { useCartStore, useAuthStore } from './store';
import { LoginModal } from './components/LoginModal';
import { getEvents } from './api';

const queryClient = new QueryClient();

function AppContent() {
  const [theme] = useState(localStorage.getItem('theme') || 'dark');
  const [selectedEventId, setSelectedEventId] = useState<number | null>(null);

  // Sort and Filter State
  const [sortBy, setSortBy] = useState<'date' | 'price' | 'name'>('date');
  const [showSortMenu, setShowSortMenu] = useState(false);
  const [filterQuery, setFilterQuery] = useState('');
  const [showFilterInput, setShowFilterInput] = useState(false);

  // Auth State
  const { user, isLoginModalOpen, setLoginModalOpen, logout } = useAuthStore();

  // Get cart open state and items
  const { toggleCart, items } = useCartStore();

  const { data: events, isLoading, error } = useQuery({
    queryKey: ['events'],
    queryFn: getEvents,
  });

  useEffect(() => {
    // Enforce dark mode for Regal look
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    localStorage.setItem('theme', theme);
  }, [theme]);

  // Derived State: Filtered & Sorted Events
  const displayedEvents = events
    ? [...events]
      .filter((event: any) => {
        if (!filterQuery) return true;
        const query = filterQuery.toLowerCase();
        return (
          event.name.toLowerCase().includes(query) ||
          event.location.toLowerCase().includes(query)
        );
      })
      .sort((a: any, b: any) => {
        if (sortBy === 'date') return new Date(a.date).getTime() - new Date(b.date).getTime();
        if (sortBy === 'price') {
          const priceA = parseFloat(a.price.replace(/[^0-9.]/g, ''));
          const priceB = parseFloat(b.price.replace(/[^0-9.]/g, ''));
          return priceA - priceB;
        }
        if (sortBy === 'name') return a.name.localeCompare(b.name);
        return 0;
      })
    : [];

  const featuredEvent = events?.[0];

  return (
    <div className="min-h-screen bg-background text-foreground transition-colors duration-300 font-sans selection:bg-primary selection:text-white">
      {/* Auth Modal */}
      <LoginModal isOpen={isLoginModalOpen} onClose={() => setLoginModalOpen(false)} />

      {/* Header */}
      <nav className="h-20 border-b border-white/10 flex items-center justify-between px-6 md:px-12 bg-black/50 backdrop-blur-md sticky top-0 z-50">
        <div className="flex items-center gap-8">
          <h1 className="text-3xl font-black tracking-tighter text-white">
            TICKETMASTER
          </h1>
          <div className="hidden md:flex gap-6 text-sm font-medium text-gray-300">
            <a href="#now-playing" className="hover:text-primary transition-colors">Movies</a>
            <button onClick={() => alert("Feature coming soon!")} className="hover:text-primary transition-colors cursor-pointer">Theatres</button>
            <button onClick={() => alert("Feature coming soon!")} className="hover:text-primary transition-colors cursor-pointer">Promos</button>
            <button onClick={() => alert("Feature coming soon!")} className="hover:text-primary transition-colors cursor-pointer">Unlimited</button>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={toggleCart} className="relative rounded-full hover:bg-white/10">
            <ShoppingCart className="w-5 h-5" />
            {items.length > 0 && (
              <span className="absolute -top-1 -right-1 bg-primary text-white text-[10px] w-4 h-4 rounded-full flex items-center justify-center font-bold">
                {items.length}
              </span>
            )}
          </Button>
          <div className="w-px h-6 bg-white/20 mx-2"></div>

          {user ? (
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 bg-white/10 px-3 py-1.5 rounded-full">
                <User className="w-4 h-4 text-primary" />
                <span className="text-sm font-bold text-white hidden md:block">{user.name}</span>
              </div>
              <Button variant="secondary" size="icon" onClick={logout} className="rounded-full bg-white/10 hover:bg-white/20 text-white w-8 h-8" title="Logout">
                <LogOut className="w-4 h-4" />
              </Button>
            </div>
          ) : (
            <Button variant="secondary" onClick={() => setLoginModalOpen(true)} className="font-bold rounded-full px-6">
              Login
            </Button>
          )}
        </div>
      </nav>

      <CartDrawer />

      {/* Hero Content - Featured Movie */}
      {featuredEvent && (
        <section className="relative h-[60vh] md:h-[70vh] w-full overflow-hidden flex items-end">
          {/* Background Image Placeholder (Gradient) */}
          <div className="absolute inset-0 bg-gradient-to-tr from-black via-gray-900 to-primary/20"></div>
          <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?q=80&w=2070&auto=format&fit=crop')] bg-cover bg-center opacity-40"></div>

          <div className="absolute inset-0 bg-gradient-to-t from-background via-background/60 to-transparent"></div>

          <div className="relative container mx-auto px-6 md:px-12 pb-20 z-10 flex flex-col md:flex-row gap-8 items-end">
            <div className="w-full md:w-2/3 space-y-4">
              <Badge variant="outline" className="text-primary border-primary tracking-widest uppercase bg-primary/10 mb-2">Now Playing</Badge>
              <h2 className="text-5xl md:text-7xl font-black text-white uppercase leading-none tracking-tight">
                {featuredEvent.name}
              </h2>
              <div className="flex items-center gap-4 text-gray-300 text-sm md:text-base font-medium">
                <span className="bg-white/10 px-2 py-1 rounded">PG-13</span>
                <span>2h 45m</span>
                <span>•</span>
                <span>{featuredEvent.location}</span>
              </div>
              <p className="max-w-xl text-gray-400 line-clamp-2">
                Experience the biggest blockbuster of the year in IMAX.
                Don't miss the chance to see it on the big screen with premium sound and comfort.
              </p>
              <div className="pt-4 flex gap-4">
                <Button
                  className="bg-primary hover:bg-primary/90 text-white px-8 py-6 text-lg rounded-full font-bold shadow-[0_0_20px_rgba(250,116,22,0.4)] transition-transform hover:scale-105"
                  onClick={() => setSelectedEventId(featuredEvent.id)}
                >
                  Get Tickets
                </Button>
                <Button variant="outline" className="px-8 py-6 text-lg rounded-full font-bold border-white/20 hover:bg-white/10">
                  Watch Trailer
                </Button>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Events Grid / Now Playing */}
      <section id="now-playing" className="container mx-auto px-6 md:px-12 py-12 scroll-mt-24">
        <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
          <h2 className="text-3xl font-bold border-l-4 border-primary pl-4">Now Playing</h2>

          <div className="flex flex-wrap gap-2 items-center">
            {/* Filter */}
            {showFilterInput ? (
              <div className="relative animate-in slide-in-from-right fade-in duration-200">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                <input
                  type="text"
                  placeholder="Filter movies..."
                  value={filterQuery}
                  onChange={(e) => setFilterQuery(e.target.value)}
                  className="bg-secondary text-foreground rounded-full pl-9 pr-4 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-primary w-48"
                  autoFocus
                />
                <button onClick={() => setShowFilterInput(false)} className="absolute right-2 top-2 text-muted-foreground hover:text-white">
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <Button variant="ghost" className="text-muted-foreground hover:text-white gap-2" onClick={() => setShowFilterInput(true)}>
                <Search className="w-4 h-4" /> Filter
              </Button>
            )}

            {/* Sort */}
            <div className="relative">
              <Button
                variant="ghost"
                className="text-muted-foreground hover:text-white gap-2"
                onClick={() => setShowSortMenu(!showSortMenu)}
              >
                Sort by: <span className="text-white font-semibold capitalize">{sortBy}</span> <ChevronDown className="w-4 h-4" />
              </Button>
              {showSortMenu && (
                <div className="absolute right-0 top-full mt-2 bg-card border border-border rounded-lg shadow-xl z-20 w-40 overflow-hidden flex flex-col">
                  <button onClick={() => { setSortBy('date'); setShowSortMenu(false); }} className={`px-4 py-2 text-left hover:bg-white/5 text-sm ${sortBy === 'date' ? 'text-primary' : ''}`}>Date</button>
                  <button onClick={() => { setSortBy('price'); setShowSortMenu(false); }} className={`px-4 py-2 text-left hover:bg-white/5 text-sm ${sortBy === 'price' ? 'text-primary' : ''}`}>Price</button>
                  <button onClick={() => { setSortBy('name'); setShowSortMenu(false); }} className={`px-4 py-2 text-left hover:bg-white/5 text-sm ${sortBy === 'name' ? 'text-primary' : ''}`}>Name</button>
                </div>
              )}
            </div>
          </div>
        </div>

        {isLoading && <div className="text-center py-20"><span className="loading loading-spinner loading-lg text-primary">Loading Movies...</span></div>}
        {error && <div className="text-center py-20 text-destructive">Unable to load movies.</div>}

        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-6">
          {displayedEvents?.map((event: any) => (
            <div key={event.id} className="group relative">
              {/* Poster Card */}
              <div
                onClick={() => setSelectedEventId(event.id)}
                className="aspect-[2/3] bg-gray-900 rounded-xl overflow-hidden relative cursor-pointer shadow-lg transition-transform duration-300 group-hover:-translate-y-2 group-hover:shadow-primary/20"
              >
                {/* Placeholder for Poster Art */}
                <div className="absolute inset-0 bg-gradient-to-b from-transparent to-black/80"></div>
                <div className="absolute inset-0 flex items-center justify-center text-gray-700 font-bold text-4xl opacity-20 -rotate-45 select-none">
                  POSTER
                </div>
                {/* Simulated Poster Image Gradient based on ID */}
                <div className={`absolute inset-0 opacity-30 bg-gradient-to-tr from-primary/10 to-blue-500/10 mix-blend-overlay`}></div>

                <div className="absolute top-2 right-2">
                  {event.status === 'Sold Out' && <Badge variant="destructive">Sold Out</Badge>}
                  {event.status === 'Selling Fast' && <Badge className="bg-orange-500 hover:bg-orange-600 text-white">Fast Selling</Badge>}
                </div>

                <div className="absolute bottom-0 left-0 right-0 p-4 transform translate-y-4 group-hover:translate-y-0 transition-transform">
                  <Button className="w-full rounded-full font-bold bg-primary hover:bg-primary/90 opacity-0 group-hover:opacity-100 transition-opacity">
                    View Showtimes
                  </Button>
                </div>
              </div>

              {/* Meta Data */}
              <div className="mt-3 space-y-1">
                <h3 className="font-bold text-lg leading-tight truncate group-hover:text-primary transition-colors cursor-pointer" onClick={() => setSelectedEventId(event.id)}>
                  {event.name}
                </h3>
                <div className="text-xs text-muted-foreground flex items-center gap-2">
                  <span>{new Date(event.date).toLocaleDateString()}</span>
                  <span>•</span>
                  <span>{event.location.split(',')[0]}</span>
                </div>
                <div className="text-xs font-bold text-primary">{event.price}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Booking Modal */}
      <AnimatePresence>
        {selectedEventId && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-end md:items-center justify-center bg-black/80 backdrop-blur-md p-0 md:p-4"
          >
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              className="bg-background w-full max-w-5xl h-[90vh] md:h-[800px] rounded-t-3xl md:rounded-3xl shadow-2xl overflow-hidden flex flex-col relative border border-white/10"
            >
              <div className="p-6 border-b border-white/10 flex justify-between items-center bg-card/50">
                <div>
                  <h3 className="text-2xl font-bold text-white flex items-center gap-2">
                    Select Seats
                    <Badge variant="outline" className="border-primary text-primary ml-2">{events?.find((e: any) => e.id === selectedEventId)?.name}</Badge>
                  </h3>
                  <p className="text-sm text-gray-400">Tap seats to add to cart</p>
                </div>
                <Button variant="ghost" size="icon" onClick={() => setSelectedEventId(null)} className="hover:bg-white/10 rounded-full">
                  <X className="w-6 h-6" />
                </Button>
              </div>

              <div className="flex-1 overflow-hidden relative bg-[#0c0c0c]">
                <SeatMap
                  eventId={selectedEventId}
                  onClose={() => setSelectedEventId(null)}
                  eventTitle={events?.find((e: any) => e.id === selectedEventId)?.name}
                  eventPrice={events?.find((e: any) => e.id === selectedEventId)?.price}
                />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AppContent />
    </QueryClientProvider>
  );
}
