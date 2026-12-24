export interface ThemeColors {
  // Backgrounds (darkest → lightest)
  bgDeep:        string; // deepest wells (tooltips, legend bg)
  bgWell:        string;
  bgNav:         string; // nav rail
  bgTopBar:      string; // top bar
  bgPanel:       string; // side panels
  bgSubHeader:   string; // sub-headers, accordion inner
  bgTableHeader: string; // table heads, stripe alternates
  bgMain:        string; // main content area
  bgCard:        string; // cards
  bgCardHover:   string; // card hover / pressed
  bgInput:       string; // inputs

  // Borders
  border:       string;
  borderLight:  string;

  // Text (lightest → darkest)
  textPrimary:   string; // #fff
  textSecondary: string; // #eee
  textDim:       string; // #ccc – slightly dimmed labels
  textMuted:     string;
  textSubtle:    string; // #555 – between muted and faint
  textFaint:     string; // #666

  // Accent
  accent:      string;
  accentHover: string;
  accentDark:  string;
  onAccent:    string;

  placeFirstBg:   string;
  placeFirstText: string;
  placeTopBg:     string;
  placeTopText:   string;
  placeTopLine:   string;
  placeMidBg:     string;
  placeMidText:   string;
  placeMidLine:   string;
  placeLowBg:     string;
  placeLowText:   string;

  // Semantic
  compareUp:    string;
  compareDown:  string;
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
  playstyleTextShadow: string;

  // UI phase 3 (docs/DESIGN-TOKENS.md §5.1)
  textOnColor:       string; // text on colored / image backgrounds (white in every theme)
  overlay:           string; // backdrop behind modal dialogs
  surfaceTint:       string; // faint fill inside cards (chart wells)
  surfaceTintRaised: string; // slightly stronger fill (summary tiles)
}

export interface Theme {
  id: string;
  colors: ThemeColors;
}

// ── Dark ──────────────────────────────────────────────────────────────────
export const darkTheme: Theme = {
  id: 'dark',
  colors: {
    bgDeep:        '#0f0f10',
    bgWell:        '#0f0f10',
    bgNav:         '#0f0f10',
    bgTopBar:      '#0f0f10',
    bgPanel:       '#171718',
    bgSubHeader:   '#1c1c1e',
    bgTableHeader: '#202022',
    bgMain:        '#141415',
    bgCard:        '#19191b',
    bgCardHover:   '#232325',
    bgInput:       '#232325',

    border:      '#28282c',
    borderLight: '#3a3a40',

    textPrimary:   '#ffffff',
    textSecondary: '#eeeeee',
    textDim:       '#cccccc',
    // Muted ≥ 4.5:1 on bgCard (small 9–10px labels use it); faint ≥ 3.5:1 for secondary hints.
    textMuted:     '#97979e',
    textSubtle:    '#555555',
    textFaint:     '#7c7c7c',

    accent:      '#ec6948',
    accentHover: '#f58266',
    accentDark:  '#d4563a',
    onAccent:    '#210a05',

    placeFirstBg:   '#ffb454',
    placeFirstText: '#1f1504',
    placeTopBg:     '#1d3b37',
    placeTopText:   '#8ff0dd',
    placeTopLine:   '#48d9bd',
    placeMidBg:     '#2f2f33',
    placeMidText:   '#e4e4e7',
    placeMidLine:   '#85858d',
    placeLowBg:     '#232326',
    placeLowText:   '#9b9ba2',

    compareUp:    '#72b896',
    compareDown:  '#d98b8d',
    success:      '#4cc38a',
    successDark:  '#27ae60',
    warning:      '#e67e22',
    warningHover: '#d35400',
    danger:       '#ef6a6e',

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
    playstyleTextShadow: '0 2px 4px rgba(0, 0, 0, 0.45)',

    textOnColor:       '#ffffff',
    overlay:           'rgba(0, 0, 0, 0.78)',
    surfaceTint:       'rgba(255, 255, 255, 0.02)',
    surfaceTintRaised: 'rgba(255, 255, 255, 0.03)',
  },
};
