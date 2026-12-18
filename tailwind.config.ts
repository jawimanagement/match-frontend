/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./index.html", // Include your HTML file if applicable
        "./src/**/*.{js,ts,jsx,tsx}", // Ensure this matches your file extensions
    ],
    theme: {
        extend: {
            colors: {
                "blueCorner": "#060c77",
                "redCorner": "#770606",
            },
            keyframes: {
                fly_old: {
                    '0%': { transform: 'translateY(100%)', opacity: 0 },
                    '50%': { opacity: 1 },
                    '100%': { transform: 'translateY(-100%)', opacity: 0 },
                },
            },
            animation: {
                fly_old: 'fly 2s linear forwards',
            },
        }
    },
    plugins: [require('tailwind-scrollbar')],
};
