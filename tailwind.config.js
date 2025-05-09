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
            }
        }
    },
    plugins: [require('tailwind-scrollbar')],
};
