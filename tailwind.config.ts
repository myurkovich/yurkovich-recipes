import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        cream: "#FAF8F5",
        terracotta: {
          50: "#FDF3EF",
          100: "#FAE3DA",
          500: "#D95D39",
          600: "#C14A28",
          700: "#9E3B1E",
        },
        sage: {
          50: "#F1F7F4",
          100: "#DCECE3",
          500: "#3D7A5A",
          600: "#2F6248",
        },
      },
    },
  },
  plugins: [],
};

export default config;
