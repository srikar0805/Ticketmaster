import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, User, Lock } from 'lucide-react';
import { Button } from './ui/Button';
import { useAuthStore } from '../store';

interface LoginModalProps {
    isOpen: boolean;
    onClose: () => void;
}

export const LoginModal: React.FC<LoginModalProps> = ({ isOpen, onClose }) => {
    const [isLogin, setIsLogin] = useState(true);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [name, setName] = useState('');
    const login = useAuthStore((state) => state.login);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const userName = name || email.split('@')[0] || 'User';
        login(userName);
        onClose();
    };

    return (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 bg-black/60 backdrop-blur-sm"
                        onClick={onClose}
                    />
                    <motion.div
                        initial={{ scale: 0.95, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0.95, opacity: 0 }}
                        className="bg-card w-full max-w-md rounded-2xl shadow-2xl relative z-10 overflow-hidden border border-border"
                    >
                        <div className="p-6 text-center">
                            <h2 className="text-2xl font-bold mb-2">{isLogin ? 'Welcome Back' : 'Create Account'}</h2>
                            <p className="text-muted-foreground text-sm">
                                {isLogin ? 'Login to access your tickets' : 'Join us to book the best seats'}
                            </p>
                            <Button variant="ghost" size="icon" className="absolute top-4 right-4" onClick={onClose}>
                                <X className="w-5 h-5" />
                            </Button>
                        </div>

                        <form onSubmit={handleSubmit} className="p-6 space-y-4 pt-0">
                            {!isLogin && (
                                <div className="space-y-2">
                                    <div className="relative">
                                        <User className="absolute left-3 top-2.5 h-5 w-5 text-muted-foreground" />
                                        <input
                                            type="text"
                                            placeholder="Full Name"
                                            required
                                            value={name}
                                            onChange={(e) => setName(e.target.value)}
                                            className="w-full bg-secondary text-foreground p-2.5 pl-10 rounded-lg border border-transparent focus:border-primary outline-none transition-colors"
                                        />
                                    </div>
                                </div>
                            )}
                            <div className="space-y-2">
                                <div className="relative">
                                    <User className="absolute left-3 top-2.5 h-5 w-5 text-muted-foreground" />
                                    <input
                                        type="email"
                                        placeholder="Email Address"
                                        required
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        className="w-full bg-secondary text-foreground p-2.5 pl-10 rounded-lg border border-transparent focus:border-primary outline-none transition-colors"
                                    />
                                </div>
                            </div>
                            <div className="space-y-2">
                                <div className="relative">
                                    <Lock className="absolute left-3 top-2.5 h-5 w-5 text-muted-foreground" />
                                    <input
                                        type="password"
                                        placeholder="Password"
                                        required
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        className="w-full bg-secondary text-foreground p-2.5 pl-10 rounded-lg border border-transparent focus:border-primary outline-none transition-colors"
                                    />
                                </div>
                            </div>

                            <Button type="submit" className="w-full font-bold text-lg py-6 mt-4">
                                {isLogin ? 'Sign In' : 'Sign Up'}
                            </Button>

                            <div className="text-center text-sm text-muted-foreground mt-4">
                                {isLogin ? "Don't have an account? " : "Already have an account? "}
                                <button
                                    type="button"
                                    className="text-primary hover:underline font-bold"
                                    onClick={() => setIsLogin(!isLogin)}
                                >
                                    {isLogin ? 'Sign Up' : 'Login'}
                                </button>
                            </div>
                        </form>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
};
