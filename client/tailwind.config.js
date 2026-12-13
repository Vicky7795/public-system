/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {
            fontFamily: {
                sans: [
                    'system-ui',
                    '-apple-system',
                    'BlinkMacSystemFont',
                    '"Segoe UI"',
                    'Roboto',
                    '"Noto Sans"',
                    '"Noto Sans Devanagari"',
                    'Arial',
                    'sans-serif',
                ],
            },
            colors: {
                govBlue: {
                    light: '#2563EB',
                    DEFAULT: '#1E3A8A',
                    hover: '#172E6E',
                    dark: '#172554',
                },
                primary: {
                    DEFAULT: 'var(--color-primary)',
                    hover: 'var(--color-primary-hover)',
                    soft: 'var(--color-primary-soft)',
                },
                saffron: {
                    DEFAULT: 'var(--color-saffron)',
                    soft: 'var(--color-saffron-soft)',
                },
                stripeMiddle: 'var(--color-stripe-middle)',
                indiaGreen: {
                    DEFAULT: 'var(--color-india-green)',
                    soft: 'var(--color-india-green-soft)',
                },
                surface: {
                    DEFAULT: 'var(--color-surface)',
                    muted: 'var(--color-surface-muted)',
                },
                premiumGold: '#B45309',
            },
            borderRadius: {
                tokenSm: 'var(--radius-sm)',
                tokenMd: 'var(--radius-md)',
                tokenLg: 'var(--radius-lg)',
            },
            boxShadow: {
                tokenSm: 'var(--shadow-sm)',
                tokenMd: 'var(--shadow-md)',
                tokenLg: 'var(--shadow-lg)',
            },
        },
    },
    plugins: [],
};
