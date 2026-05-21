/** @type {import('tailwindcss').Config} */
module.exports = {
  prefix: 'df-',
  // Dark mode is opt-in: `dark:` utilities only apply when an ancestor has
  // the `.dtf-dark` class, which the Datafast component adds solely when a
  // `theme.dark` object is provided and the OS prefers a dark scheme.
  darkMode: ['class', '.dtf-dark'],
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        foreground: '#000000',
      },
    },
  },
  plugins: [],
};
