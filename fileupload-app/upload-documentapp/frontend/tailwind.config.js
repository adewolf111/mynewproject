/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],

  // --- Living alongside Bootstrap ---------------------------------------
  // preflight:false  -> Tailwind does not ship its own CSS reset, so
  //                     Bootstrap Reboot stays the single source of truth
  //                     for base element styling.
  // important:'#root'-> every Tailwind utility is emitted as `#root .p-4`,
  //                     which outranks Bootstrap's single-class selectors on
  //                     the classes they share (.container, .border, .shadow,
  //                     .rounded, .fixed ...) without using !important.
  corePlugins: { preflight: false },
  important: '#root',

  theme: {
    extend: {
      colors: {
        brand: {
          50: '#eef4ff', 100: '#d9e6ff', 200: '#bcd4ff', 300: '#8eb6ff',
          400: '#598dff', 500: '#3366f2', 600: '#2148d8', 700: '#1b39ae',
          800: '#1a3289', 900: '#1b2f6e',
        },
      },
      boxShadow: {
        card: '0 1px 2px rgba(16,24,40,.06), 0 1px 3px rgba(16,24,40,.1)',
        lift: '0 12px 24px -8px rgba(16,24,40,.18)',
      },
    },
  },
  plugins: [],
};
