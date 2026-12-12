import fs from "fs";
import path from "path";

const FONTS_DIR = path.join(process.cwd(), "public", "fonts");

const FONT_REQUESTS = [
  {
    family: "Manrope",
    weights: [{ weight: 700, filename: "Manrope-Bold.ttf" }],
  },
  {
    family: "PT Serif",
    weights: [
      { weight: 400, filename: "PTSerif-Regular.ttf" },
      { weight: 700, filename: "PTSerif-Bold.ttf" },
    ],
  },
  {
    family: "Onest",
    weights: [
      { weight: 400, filename: "Onest-Regular.ttf" },
      { weight: 700, filename: "Onest-Bold.ttf" },
    ],
  },
  {
    family: "JetBrains Mono",
    weights: [{ weight: 400, filename: "JetBrainsMono-Regular.ttf" }],
  },
  {
    family: "Cormorant Garamond",
    weights: [{ weight: 700, filename: "CormorantGaramond-Bold.ttf" }],
  },
  {
    family: "Golos Text",
    weights: [
      { weight: 400, filename: "GolosText-Regular.ttf" },
      { weight: 700, filename: "GolosText-Bold.ttf" },
    ],
  },
  {
    family: "Rubik",
    weights: [{ weight: 700, filename: "Rubik-Bold.ttf" }],
  },
  {
    family: "IBM Plex Sans",
    weights: [
      { weight: 400, filename: "IBMPlexSans-Regular.ttf" },
      { weight: 700, filename: "IBMPlexSans-Bold.ttf" },
    ],
  },
  {
    family: "Lora",
    weights: [
      { weight: 400, filename: "Lora-Regular.ttf" },
      { weight: 700, filename: "Lora-Bold.ttf" },
    ],
  },
];

async function fetchCssForFont(family, weight) {
  const encoded = encodeURIComponent(family).replace(/%20/g, "+");
  const url = `https://fonts.googleapis.com/css2?family=${encoded}:wght@${weight}&display=swap`;
  // Legacy Android/Safari UA prompts Google Fonts to return direct .ttf URLs instead of woff2
  const res = await fetch(url, {
    headers: {
      "User-Agent": "Mozilla/5.0 (Linux; U; Android 2.2; en-us) AppleWebKit/533.1 (KHTML, like Gecko) Version/4.0 Mobile Safari/533.1",
    },
  });
  if (!res.ok) {
    throw new Error(`CSS fetch failed for ${family} ${weight}: ${res.status}`);
  }
  return res.text();
}

function extractTtfUrl(css) {
  const match = css.match(/url\((https:\/\/[^)]+\.ttf)\)/);
  return match ? match[1] : null;
}

async function main() {
  fs.mkdirSync(FONTS_DIR, { recursive: true });
  for (const item of FONT_REQUESTS) {
    for (const w of item.weights) {
      const target = path.join(FONTS_DIR, w.filename);
      const css = await fetchCssForFont(item.family, w.weight);
      const ttfUrl = extractTtfUrl(css);
      if (!ttfUrl) {
        throw new Error(`No .ttf URL found in Google Fonts CSS for ${item.family} ${w.weight}`);
      }
      const fontRes = await fetch(ttfUrl);
      if (!fontRes.ok) {
        throw new Error(`Font download failed for ${w.filename}: ${fontRes.status}`);
      }
      const buf = Buffer.from(await fontRes.arrayBuffer());
      if (buf.length < 15000) {
        throw new Error(`Downloaded font ${w.filename} is too small (${buf.length} bytes)`);
      }
      fs.writeFileSync(target, buf);
      console.log(`Saved ${w.filename} (${buf.length} bytes)`);
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
