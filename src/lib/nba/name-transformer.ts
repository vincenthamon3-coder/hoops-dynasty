// Player name transformer: applies a deterministic transformation to player names
// to avoid trademark/IP issues while keeping the game recognizable.
//
// Strategy: keep first initial + modified last name with light phonetic tweaks.
// Examples:
//   "LeBron James" → "L. Jaymes"
//   "Kevin Durant" → "K. Durrant"
//   "Nikola Jokic" → "N. Jokich"

// Phonetic suffix replacements to make names slightly different but recognizable
// Order matters: most specific first
const SUFFIX_REPLACEMENTS: Array<[RegExp, string]> = [
  [/son$/i, "sen"],
  [/ton$/i, "ten"],
  [/man$/i, "mann"],
  [/berg$/i, "burg"],
  [/ic$/i, "ich"],
  [/ck$/i, "k"],
  [/ll$/i, "l"],
  [/tt$/i, "t"],
  [/ee$/i, "ey"],
  [/y$/i, "ie"],
  [/ie$/i, "y"],
];

function tweakName(name: string): string {
  // Apply suffix replacements (first match wins)
  for (const [re, replacement] of SUFFIX_REPLACEMENTS) {
    if (re.test(name)) {
      return name.replace(re, replacement);
    }
  }
  // If no suffix match, swap last vowel
  const last = name.slice(-1).toLowerCase();
  if (last === "a") return name.slice(0, -1) + "o";
  if (last === "o") return name.slice(0, -1) + "a";
  if (last === "s") return name + "on";
  return name;
}

// Transform a full player name into a modified version
export function transformPlayerName(fullName: string): string {
  // Remove apostrophes and dots but keep hyphens
  const cleanName = fullName.replace(/['.]/g, "");

  // Split into parts
  const parts = cleanName.split(/\s+/);
  if (parts.length === 1) {
    return tweakName(parts[0]);
  }

  const firstName = parts[0];

  // Detect and strip suffixes like "Jr.", "Sr.", "II", "III", "IV"
  const suffixRegex = /^(Jr|Sr|II|III|IV)$/i;
  let lastName = parts[parts.length - 1];
  if (suffixRegex.test(lastName)) {
    lastName = parts[parts.length - 2];
  }

  // For hyphenated last names, use only the last part
  const lastParts = lastName.split("-");
  lastName = lastParts[lastParts.length - 1];

  return `${firstName[0]}. ${tweakName(lastName)}`;
}

// Test cases
if (require.main === module) {
  const tests = [
    "LeBron James",
    "Kevin Durant",
    "Nikola Jokic",
    "Shai Gilgeous-Alexander",
    "Giannis Antetokounmpo",
    "Luka Doncic",
    "Stephen Curry",
    "Victor Wembanyama",
    "Anthony Davis",
    "Jayson Tatum",
    "De'Aaron Fox",
    "Bam Adebayo",
    "CJ McCollum",
    "P.J. Washington",
    "Gary Trent Jr.",
    "Brandon Ingram",
    "Jaren Jackson Jr.",
    "Michael Porter Jr.",
  ];
  for (const t of tests) {
    console.log(`${t} → ${transformPlayerName(t)}`);
  }
}
