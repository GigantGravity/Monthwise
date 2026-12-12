/** Maus/Trackpad statt Touch: dort ist eine Hardware-Tastatur üblich, Autofokus stört nicht */
export const hasFinePointer = () => window.matchMedia('(hover: hover) and (pointer: fine)').matches
