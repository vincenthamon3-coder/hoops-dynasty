// Generate PWA icons (192x192 and 512x512) with the 🏀 emoji on orange background
import sharp from "sharp";
import { writeFileSync } from "fs";

async function generateIcon(size: number, path: string) {
  // Create an SVG with basketball emoji on orange gradient background
  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#f97316"/>
      <stop offset="100%" stop-color="#dc2626"/>
    </linearGradient>
  </defs>
  <rect width="${size}" height="${size}" fill="url(#bg)"/>
  <text x="50%" y="50%" font-size="${size * 0.6}" text-anchor="middle" dominant-baseline="central">🏀</text>
</svg>`;

  const png = await sharp(Buffer.from(svg)).png().toBuffer();
  writeFileSync(path, png);
  console.log(`✓ Generated ${path} (${size}x${size})`);
}

async function main() {
  await generateIcon(192, "/home/z/my-project/public/icon-192.png");
  await generateIcon(512, "/home/z/my-project/public/icon-512.png");
  await generateIcon(1024, "/home/z/my-project/public/icon-1024.png");
  // Favicon
  await generateIcon(32, "/home/z/my-project/public/favicon.png");
  console.log("\n✅ All icons generated!");
}

main().catch(console.error);
