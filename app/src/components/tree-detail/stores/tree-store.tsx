import { create } from "zustand";

// Baumbook: nur noch Auswahl und Hover auf der Karte. Baumdaten kommen aus den
// erzeugten Dateien (src/baumbook/daten.ts), Gießen und Adoptieren entfallen.
interface TreeStore {
	selectedTreeId: string | undefined;
	setSelectedTreeId: (selectedTreeId: string | undefined) => void;

	hoveredTreeId: string | undefined;
	setHoveredTreeId: (hoveredTreeId: string | undefined) => void;
}

export const useTreeStore = create<TreeStore>()((set) => ({
	selectedTreeId: undefined,
	setSelectedTreeId: (selectedTreeId) => {
		set({ selectedTreeId });
	},

	hoveredTreeId: undefined,
	setHoveredTreeId: (hoveredTreeId) => {
		set({ hoveredTreeId });
	},
}));
