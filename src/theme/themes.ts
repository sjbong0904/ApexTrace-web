export interface ThemeColors {
  // Backgrounds (darkest → lightest)
  bgDeep:        string; // #111 – deepest wells (tooltips, legend bg)
  bgNav:         string; // #000 – nav rail
  bgTopBar:      string; // #101010 – top bar
  bgPanel:       string; // #181818 – side panels
  bgSubHeader:   string; // #1a1a1a – sub-headers, accordion inner
  bgTableHeader: string; // #202020 – table heads, stripe alternates
  bgMain:        string; // #1e1e1e – main content area
  bgCard:        string; // #252525 – cards
  bgCardHover:   string; // #2a2a2a – card hover / pressed
  bgInput:       string; // #2a2a2a – inputs

  // Borders
  border:       string; // #333
  borderLight:  string; // #444

  // Text (lightest → darkest)
  textPrimary:   string; // #fff
  textSecondary: string; // #eee
  textDim:       string; // #ccc – slightly dimmed labels
  textMuted:     string; // #888
  textSubtle:    string; // #555 – between muted and faint
  textFaint:     string; // #666

  // Accent (brand red)
  accent:      string;
  accentHover: string;
  accentDark:  string;

  // Semantic
  success:      string;
  successDark:  string;
  warning:      string;
  warningHover: string;
  danger:       string;

  // Game mode badges
  modeRanked: string;
  modeTrio:   string;
  modeDuo:    string;
  modeOther:  string;

  // Rank / performance tiers (1 · 2–5 · 6–10 · 11+)
  rankFirst: string;
  rankTop5:  string;
  rankMid:   string;
  rankOther: string;

  // Playstyle badge (gradient cards — always light text on colorful bg)
  playstyleText:       string;
  playstyleLabel:      string;
  playstyleIcon:       string;
  playstyleTextShadow: string;
}

export interface Theme {
  id: 'dark' | 'light';
  name: string;
  colors: ThemeColors;
}

// ── Dark ──────────────────────────────────────────────────────────────────
export const darkTheme: Theme = {
  id: 'dark',
  name: '다크',
  colors: {
    bgDeep:        '#0f0f10',
    bgNav:         '#0f0f10',
    bgTopBar:      '#0f0f10',
    bgPanel:       '#141415',
    bgSubHeader:   '#141415',
    bgTableHeader: '#19191b',
    bgMain:        '#141415',
    bgCard:        '#19191b',
    bgCardHover:   '#232325',
    bgInput:       '#232325',

    border:      '#28282c',
    borderLight: '#36363b',

    textPrimary:   '#ededed',
    textSecondary: '#d4d4d8',
    textDim:       '#b4b4b9',
    // Muted ≥ 4.5:1 on bgCard (small 9–10px labels use it); faint ≥ 3.5:1 for secondary hints.
    textMuted:     '#8e8e94',
    textSubtle:    '#4a4a50',
    textFaint:     '#75757c',

    accent:      '#e8513f',
    accentHover: '#ff6a55',
    accentDark:  '#c93a28',

    success:      '#4cc38a',
    successDark:  '#3aa874',
    warning:      '#e67e22',
    warningHover: '#d35400',
    danger:       '#e5484d',

    modeRanked: '#d97aff',
    modeTrio:   '#509df5',
    modeDuo:    '#ffaf6d',
    modeOther:  '#fd9daa',

    rankFirst: '#ffb454',
    rankTop5:  '#2dd4bf',
    rankMid:   '#c8d0d4',
    rankOther: '#8b949e',

    playstyleText:       '#ffffff',
    playstyleLabel:      'rgba(255, 255, 255, 0.75)',
    playstyleIcon:       'rgba(255, 255, 255, 0.6)',
    playstyleTextShadow: '0 2px 4px rgba(0, 0, 0, 0.45)',
  },
};

// ── Light (warm neutral — paper-like surfaces, soft contrast) ───────────────
export const lightTheme: Theme = {
  id: 'light',
  name: '라이트',
  colors: {
    bgDeep:        '#e9e9eb',
    bgNav:         '#ffffff',
    bgTopBar:      '#ffffff',
    bgPanel:       '#fafafa',
    bgSubHeader:   '#fafafa',
    bgTableHeader: '#f4f4f5',
    bgMain:        '#fafafa',
    bgCard:        '#ffffff',
    bgCardHover:   '#f4f4f5',
    bgInput:       '#ffffff',

    border:      '#e4e4e7',
    borderLight: '#d4d4d8',

    textPrimary:   '#171717',
    textSecondary: '#262626',
    textDim:       '#404040',
    textMuted:     '#5f5f66',
    textSubtle:    '#a1a1aa',
    textFaint:     '#71717a',

    accent:      '#d23f2d',
    accentHover: '#e8513f',
    accentDark:  '#b8382b',

    success:      '#1a8f4e',
    successDark:  '#157a43',
    warning:      '#c2780a',
    warningHover: '#a36408',
    danger:       '#d64537',

    modeRanked: '#7c3aed',
    modeTrio:   '#1d6fd4',
    modeDuo:    '#d4610a',
    modeOther:  '#c0266a',

    rankFirst: '#d97706',
    rankTop5:  '#0f766e',
    rankMid:   '#736e68',
    rankOther: '#a8a29e',

    playstyleText:       '#ffffff',
    playstyleLabel:      'rgba(255, 255, 255, 0.85)',
    playstyleIcon:       'rgba(255, 255, 255, 0.7)',
    playstyleTextShadow: '0 1px 3px rgba(0, 0, 0, 0.35)',
  },
};

export const ALL_THEMES: Theme[] = [darkTheme, lightTheme];
