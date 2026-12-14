/** Which tab, node and item the main menu and pause screen are showing. */
export const menuState = {
  /** Bottom-nav tab: 'mapa', 'heroi', 'masm'... */
  tab: 'mapa',
  /** Phase node selected on the world map. */
  selectedNode: null as number | null,
  /** Sub-tab of the hero screen: 'heroi', 'equip' or 'tal'. */
  heroSubTab: 'heroi',
  /** Inventory item (by uid) selected in the equipment grid. */
  selectedItemId: null as string | null,
  /** The world shown on the map is not unlocked yet. */
  isWorldLocked: false,
  /** Tab of the pause-screen stats panel: 'st' (stats), 'ab' (abilities)... */
  pauseStatsTab: 'st',
  /** The pause overlay is open over a running game. */
  isPauseMenuOpen: false,
  /** Whether the daily reward check has already run from buildMenu/tutorial. */
  dailyChecked: false,
  /** Whether the daily reward check has already run on character entry. */
  dailyEnteredChecked: false,
};

/** The turning hero figure on the hero screen. */
export const heroPreview = {
  /** Facing (sheet row: 0 up, 1 left, 2 down, 3 right). */
  facing: 2,
  /** Seconds since the last automatic quarter turn. */
  turnTimer: 0,
  /** Active drag that rotates the hero by hand. */
  drag: null as { x: number } | null,
};
