/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    darkMode: 'class', // Enable class-based dark mode
    theme: {
        extend: {
            colors: {
                // Custom color palette
                dark: {
                    bg: '#0a0a0a',
                    card: '#121212',
                    border: 'rgba(255,255,255,0.1)',
                },
                light: {
                    bg: '#ffffff',
                    card: '#f9fafb',
                    border: '#e5e7eb',
                },
                primary: {
                    DEFAULT: '#6366f1', // Indigo 500
                    foreground: '#ffffff',
                },
                accent: {
                    DEFAULT: '#8b5cf6', // Violet 500
                }
            },
            animation: {
                'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
            }
        },
    },
    plugins: [],
}
