// NBA teams metadata (30 teams)
// Colors based on official team colors

export interface TeamMeta {
  nbaId: number;
  city: string;
  name: string;
  abbr: string;
  conference: "East" | "West";
  division: string;
  primaryColor: string;
  accentColor: string;
  logo: string; // emoji or short text
}

export const TEAMS: TeamMeta[] = [
  // Eastern - Atlantic
  { nbaId: 1, city: "Boston", name: "Celtics", abbr: "BOS", conference: "East", division: "Atlantic", primaryColor: "#007A33", accentColor: "#BA9653", logo: "☘️" },
  { nbaId: 2, city: "Brooklyn", name: "Nets", abbr: "BKN", conference: "East", division: "Atlantic", primaryColor: "#000000", accentColor: "#FFFFFF", logo: "🏀" },
  { nbaId: 3, city: "New York", name: "Knicks", abbr: "NYK", conference: "East", division: "Atlantic", primaryColor: "#006BB6", accentColor: "#F58426", logo: "🍎" },
  { nbaId: 4, city: "Philadelphia", name: "76ers", abbr: "PHI", conference: "East", division: "Atlantic", primaryColor: "#006BB6", accentColor: "#ED174C", logo: "🔔" },
  { nbaId: 5, city: "Toronto", name: "Raptors", abbr: "TOR", conference: "East", division: "Atlantic", primaryColor: "#CE1141", accentColor: "#000000", logo: "🦖" },
  // Eastern - Central
  { nbaId: 6, city: "Chicago", name: "Bulls", abbr: "CHI", conference: "East", division: "Central", primaryColor: "#CE1141", accentColor: "#000000", logo: "🐂" },
  { nbaId: 7, city: "Cleveland", name: "Cavaliers", abbr: "CLE", conference: "East", division: "Central", primaryColor: "#860038", accentColor: "#FDBB30", logo: "⚔️" },
  { nbaId: 8, city: "Detroit", name: "Pistons", abbr: "DET", conference: "East", division: "Central", primaryColor: "#C8102E", accentColor: "#1D42BA", logo: "🏭" },
  { nbaId: 9, city: "Indiana", name: "Pacers", abbr: "IND", conference: "East", division: "Central", primaryColor: "#002D62", accentColor: "#FDBB30", logo: "🏎️" },
  { nbaId: 10, city: "Milwaukee", name: "Bucks", abbr: "MIL", conference: "East", division: "Central", primaryColor: "#00471B", accentColor: "#EEE1C6", logo: "🦌" },
  // Eastern - Southeast
  { nbaId: 11, city: "Atlanta", name: "Hawks", abbr: "ATL", conference: "East", division: "Southeast", primaryColor: "#E03A3E", accentColor: "#C1D32F", logo: "🦅" },
  { nbaId: 12, city: "Charlotte", name: "Hornets", abbr: "CHA", conference: "East", division: "Southeast", primaryColor: "#1D1160", accentColor: "#00788C", logo: "🐝" },
  { nbaId: 13, city: "Miami", name: "Heat", abbr: "MIA", conference: "East", division: "Southeast", primaryColor: "#98002E", accentColor: "#F9A01B", logo: "🔥" },
  { nbaId: 14, city: "Orlando", name: "Magic", abbr: "ORL", conference: "East", division: "Southeast", primaryColor: "#0077C0", accentColor: "#C4CED4", logo: "✨" },
  { nbaId: 15, city: "Washington", name: "Wizards", abbr: "WAS", conference: "East", division: "Southeast", primaryColor: "#002B5C", accentColor: "#E31837", logo: "🧙" },
  // Western - Northwest
  { nbaId: 16, city: "Denver", name: "Nuggets", abbr: "DEN", conference: "West", division: "Northwest", primaryColor: "#0E2240", accentColor: "#FEC524", logo: "⛏️" },
  { nbaId: 17, city: "Minnesota", name: "Timberwolves", abbr: "MIN", conference: "West", division: "Northwest", primaryColor: "#0C2340", accentColor: "#236192", logo: "🐺" },
  { nbaId: 18, city: "Oklahoma City", name: "Thunder", abbr: "OKC", conference: "West", division: "Northwest", primaryColor: "#007AC1", accentColor: "#EF3B24", logo: "⚡" },
  { nbaId: 19, city: "Portland", name: "Trail Blazers", abbr: "POR", conference: "West", division: "Northwest", primaryColor: "#E03A3E", accentColor: "#000000", logo: "🌲" },
  { nbaId: 20, city: "Utah", name: "Jazz", abbr: "UTA", conference: "West", division: "Northwest", primaryColor: "#002B5C", accentColor: "#00471B", logo: "🎷" },
  // Western - Pacific
  { nbaId: 21, city: "Golden State", name: "Warriors", abbr: "GSW", conference: "West", division: "Pacific", primaryColor: "#1D428A", accentColor: "#FFC72C", logo: "🌉" },
  { nbaId: 22, city: "LA", name: "Clippers", abbr: "LAC", conference: "West", division: "Pacific", primaryColor: "#C8102E", accentColor: "#1D428A", logo: "⛵" },
  { nbaId: 23, city: "Los Angeles", name: "Lakers", abbr: "LAL", conference: "West", division: "Pacific", primaryColor: "#552583", accentColor: "#FDB927", logo: "👑" },
  { nbaId: 24, city: "Phoenix", name: "Suns", abbr: "PHX", conference: "West", division: "Pacific", primaryColor: "#1D1160", accentColor: "#E56020", logo: "☀️" },
  { nbaId: 25, city: "Sacramento", name: "Kings", abbr: "SAC", conference: "West", division: "Pacific", primaryColor: "#5A2D81", accentColor: "#63727A", logo: "👑" },
  // Western - Southwest
  { nbaId: 26, city: "Dallas", name: "Mavericks", abbr: "DAL", conference: "West", division: "Southwest", primaryColor: "#00538C", accentColor: "#002B5E", logo: "🐴" },
  { nbaId: 27, city: "Houston", name: "Rockets", abbr: "HOU", conference: "West", division: "Southwest", primaryColor: "#CE1141", accentColor: "#000000", logo: "🚀" },
  { nbaId: 28, city: "Memphis", name: "Grizzlies", abbr: "MEM", conference: "West", division: "Southwest", primaryColor: "#5D76A9", accentColor: "#12173F", logo: "🐻" },
  { nbaId: 29, city: "New Orleans", name: "Pelicans", abbr: "NOP", conference: "West", division: "Southwest", primaryColor: "#0C2340", accentColor: "#C8102E", logo: "🦜" },
  { nbaId: 30, city: "San Antonio", name: "Spurs", abbr: "SAS", conference: "West", division: "Southwest", primaryColor: "#C4CED4", accentColor: "#000000", logo: "🤠" },
];
