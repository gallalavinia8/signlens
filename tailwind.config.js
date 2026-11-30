// Colors are CSS variables (see src/index.css) so the High contrast setting can swap them at runtime.
const c = (name) => `rgb(var(--c-${name}) / <alpha-value>)`;

export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
        display: ['"Barlow Condensed"', "Impact", "sans-serif"]
      },
      colors: {
        canvas: c("canvas"),
        surface: c("surface"),
        ink: c("ink"),
        muted: c("muted"),
        subtle: c("subtle"),
        line: c("line"),
        lilac: c("lilac"),
        violet: c("violet"),
        deep: c("deep"),
        accent: {
          DEFAULT: c("accent"),
          hover: c("accent-hover"),
          soft: c("accent-soft")
        },
        success: c("success"),
        danger: c("danger"),
        warning: c("warning")
      }
    }
  }
};
