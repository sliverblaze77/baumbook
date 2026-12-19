/** @type {import('tailwindcss').Config} */
// eslint-disable-next-line @technologiestiftung/no-default-export
export default {
	content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
	theme: {
		extend: {
			fontFamily: {
				// Baumbook: Herbarium-Schriften
				sans: ["Inter Variable", "IBM", "system-ui", "sans-serif"],
				serif: ["Fraunces Variable", "Georgia", "serif"],
			},
			colors: {
				// Baumbook: Herbarium-Farben
				"bb-papier": "#f4eee2",
				"bb-blatt": "#fbf8f1",
				"bb-gruen": "#1f3d2b",
				"bb-rost": "#8a3b12",
				"bb-orange": "#d9741f",
				"bb-tinte": "#1f2a20",
				"bb-grau": "#6b6252",
				"bb-linie": "#d9cfbb",
				"bb-linie-dunkel": "#b8ad97",
				"gdk-gray": "#2C303B",
				"gdk-light-gray": "#808080",
				"gdk-lighter-gray": "#EFEFEF",
				"gdk-white": "#FEFEFE",

				"gdk-blue": "#1169EE",
				"gdk-light-blue": "#96BCF4",
				"gdk-lighter-blue": "#E7F0FD",
				"gdk-dark-blue": "#0A4295",

				"gdk-dark-red": "#BD0909",
				"gdk-light-red": "#DA7B7B",

				"gdk-dark-green": "#07964E",
				"gdk-purple": "#660A9C",
				"gdk-orange": "#FF8617",

				"gdk-watering-blue": "#468AEF",
				"gdk-groundwater-blue": "#7AEFF7",
				"gdk-rain-blue": "#0B4295",
				"gdk-distric-watering-green": "#4CDA3F",

				"gdk-neon-green": "#3DF99A",
				"gdk-tree-orange": "#FD9531",
				"gdk-tree-yellow": "#FDE725",
				"gdk-tree-gray": "#CBCBCB",
				"gdk-bar-blue": "#5695F4",
			},
			blur: {
				xs: "2px",
			},
			boxShadow: {
				"gdk-soft": "0px 3px 6px 0px rgba(184, 184, 184, 0.10);",
				"gdk-hard": "0px 3px 6px 0px rgba(105, 105, 105, 0.10);",
				"gdk-hard-up": "0px -3px 6px 0px rgba(105, 105, 105, 0.08);",
			},
			keyframes: {
				shimmer: {
					"100%": { transform: "translateX(100%)" },
				},
			},
		},
	},
	plugins: [],
	future: {
		hoverOnlyWhenSupported: true,
	},
};
