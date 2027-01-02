export function getDraftingIds(idPrefix: string) {
  return {
    hatchGround: `${idPrefix}-hatch-ground`,
    hatchConcrete: `${idPrefix}-hatch-concrete`,
    soilDots: `${idPrefix}-soil-dots`,
    axisArrow: `${idPrefix}-axis-arrow`,
    harpoonTeal: `${idPrefix}-harpoon-teal`,
  };
}
