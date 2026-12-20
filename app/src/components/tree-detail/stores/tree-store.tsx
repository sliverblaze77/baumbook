import { create } from "zustand";

// Baumbuch: nur noch Auswahl und Hover auf der Karte. Baumdaten kommen aus den
// erzeugten Dateien (src/baumbuch/daten.ts), Gießen und Adoptieren entfallen.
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
