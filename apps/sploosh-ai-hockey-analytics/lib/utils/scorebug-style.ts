// Official NHL primary colors keyed by abbreviation; the panel background blends the two teams
const TEAM_COLORS: Record<string, string> = {
  ANA: '#F47A38', BOS: '#FFB81C', BUF: '#003087', CGY: '#C8102E', CAR: '#CC0000', CHI: '#CF0A2C',
  COL: '#6F263D', CBJ: '#002654', DAL: '#006847', DET: '#CE1126', EDM: '#FF4C00', FLA: '#C8102E',
  LAK: '#A2AAAD', MIN: '#154734', MTL: '#AF1E2D', NSH: '#FFB81C', NJD: '#CE1126', NYI: '#00539B',
  NYR: '#0038A8', OTT: '#C52032', PHI: '#F74902', PIT: '#FFB81C', SEA: '#68A2B9', SJS: '#006D75',
  STL: '#002F87', TBL: '#002868', TOR: '#00205B', UTA: '#6CACE4', VAN: '#00843D', VGK: '#B4975A',
  WSH: '#C8102E', WPG: '#041E42',
}

// Secondary colors, used when the two primaries are too close to tell apart
const TEAM_ALT_COLORS: Record<string, string> = {
  ANA: '#B09862', BOS: '#2b2b2b', BUF: '#FCB514', CGY: '#F1BE48', CAR: '#1c1c1c', CHI: '#1c1c1c',
  COL: '#236192', CBJ: '#CE1126', DAL: '#8F8F8C', DET: '#7a0a18', EDM: '#041E42', FLA: '#041E42',
  LAK: '#1c1c1c', MIN: '#A6192E', MTL: '#192168', NSH: '#041E42', NJD: '#1c1c1c', NYI: '#F47D30',
  NYR: '#CE1126', OTT: '#1c1c1c', PHI: '#1c1c1c', PIT: '#1c1c1c', SEA: '#001628', SJS: '#1c1c1c',
  STL: '#FCB514', TBL: '#001a45', TOR: '#001a45', UTA: '#1c1c1c', VAN: '#041C2C', VGK: '#333F42',
  WSH: '#041E42', WPG: '#004C97',
}

const teamColor = (abbrev?: string) => (abbrev && TEAM_COLORS[abbrev]) || '#475569'

const rgb = (hex: string): [number, number, number] => {
  const h = hex.replace('#', '')
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]
}

const colorDistance = (a: string, b: string) => {
  const [r1, g1, b1] = rgb(a)
  const [r2, g2, b2] = rgb(b)
  return Math.sqrt((r1 - r2) ** 2 + (g1 - g2) ** 2 + (b1 - b2) ** 2)
}

/**
 * Colors for the two sides of the scorebug. Uses each team's primary color; when the primaries are too
 * close to tell apart (for example FLA and OTT, both red), the home side switches to its secondary color.
 */
export function scorebugColors(awayAbbrev?: string, homeAbbrev?: string): { away: string; home: string } {
  const away = teamColor(awayAbbrev)
  const home = teamColor(homeAbbrev)
  if (colorDistance(away, home) >= 110) return { away, home }
  const alt = (homeAbbrev && TEAM_ALT_COLORS[homeAbbrev]) || '#1c1c1c'
  return { away, home: colorDistance(away, alt) >= 110 ? alt : '#1c1c1c' }
}

export function splitScorebugBackground(away: string, home: string, angle = 90) {
  return `linear-gradient(${angle}deg, ${away} 0%, ${away} 49.5%, #f8fafc 49.5%, #f8fafc 50.5%, ${home} 50.5%, ${home} 100%)`
}
