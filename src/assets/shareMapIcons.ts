/** 64 × 64 silhouettes for the ends of a life on the share card and the match map. Even-odd fill. */
export const ICON_VIEW_BOX = 64;

/** The combat log's death icon (`events/death.png`), redrawn as a path so it stays sharp in any color. */
export const DEATH_ICON_PATH = [
    'M17 11H46L56 21V48H47V61H40V52H35V61H28V52H23V61H16V48H6V21Z',
    'M11.5 27.5L15 24L20.5 29.5L26 24L29.5 27.5L24 33L29.5 38.5L26 42L20.5 36.5L15 42L11.5 38.5L17 33Z',
    'M33.5 27.5L37 24L42.5 29.5L48 24L51.5 27.5L46 33L51.5 38.5L48 42L42.5 36.5L37 42L33.5 38.5L39 33Z',
].join('');

export const TROPHY_ICON_PATH = [
    'M16 5H48V11H61V18C61 28 55 35 45.5 37C43 41 40 43.5 36 44.5V50H46V59H18V50H28V44.5C24 43.5 21 41 18.5 37C9 35 3 28 3 18V11H16Z',
    'M9 17H16V24C16 26.5 16.3 28.5 16.8 30.5C12 28.5 9 24 9 18Z',
    'M55 17H48V24C48 26.5 47.7 28.5 47.2 30.5C52 28.5 55 24 55 18Z',
].join('');
