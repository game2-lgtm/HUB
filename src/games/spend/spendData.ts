export interface SpendItem {
  id: string;
  name: string;
  price: number;
  glyph: string;
  category: 'Everyday' | 'Luxury' | 'Real Estate' | 'Mega' | 'Absurd';
  maxQty?: number;
  blurb: string;
}

export interface DailyFortune {
  title: string;
  persona: string;
  budget: number;
}

export const DAILY_FORTUNES: DailyFortune[] = [
  { title: "The Classic Vault", persona: "A tidy $100 Billion waiting to be burned.", budget: 100_000_000_000 },
  { title: "Orbital Inheritance", persona: "You inherited $145 Billion from an eccentric asteroid miner.", budget: 145_000_000_000 },
  { title: "Tech Exit Friday", persona: "Your one-button app just sold for $80 Billion.", budget: 80_000_000_000 },
  { title: "Sovereign Surplus", persona: "You were accidentally wired $120 Billion. Spend fast.", budget: 120_000_000_000 },
];

export const SPEND_ITEMS: SpendItem[] = [
  { id: 'coffee', name: 'Artisanal Espresso', price: 4, glyph: '☕', category: 'Everyday', blurb: 'Single-origin double shot' },
  { id: 'taco', name: 'Street Taco Trio', price: 12, glyph: '🌮', category: 'Everyday', blurb: 'Extra cilantro and lime' },
  { id: 'book', name: 'Hardcover Novel', price: 28, glyph: '📕', category: 'Everyday', blurb: 'Fresh off the press' },
  { id: 'sneakers', name: 'Limited Sneakers', price: 240, glyph: '👟', category: 'Everyday', blurb: 'Deadstock collector drop' },
  { id: 'phone', name: 'Flagship Smartphone', price: 1200, glyph: '📱', category: 'Everyday', blurb: 'Titanium frame, 1TB' },
  { id: 'pc', name: 'Dream Gaming Rig', price: 4500, glyph: '🖥️', category: 'Luxury', blurb: 'Liquid-cooled everything' },
  { id: 'rolex', name: 'Vintage Chronograph', price: 28000, glyph: '⌚', category: 'Luxury', blurb: 'Sweeping mechanical movement' },
  { id: 'ev', name: 'Flagship Electric Sedan', price: 95000, glyph: '🚘', category: 'Luxury', blurb: 'Zero to sixty in 2.1s' },
  { id: 'supercar', name: 'Italian Supercar', price: 420000, glyph: '🏎️', category: 'Luxury', blurb: 'Carbon tub, V12 roar' },
  { id: 'tiny-home', name: 'Nordic Cabin', price: 350000, glyph: '🏡', category: 'Real Estate', blurb: 'Cedar sauna included' },
  { id: 'penthouse', name: 'Skyline Penthouse', price: 18_000_000, glyph: '🏙️', category: 'Real Estate', blurb: 'Private elevator & terrace' },
  { id: 'island', name: 'Private Tropical Island', price: 45_000_000, glyph: '🏝️', category: 'Real Estate', blurb: 'Coral lagoon and airstrip' },
  { id: 'jet', name: 'Long-Range Private Jet', price: 72_000_000, glyph: '🛩️', category: 'Luxury', blurb: 'Nonstop Tokyo to London' },
  { id: 'yacht', name: '110m Superyacht', price: 250_000_000, glyph: '🛥️', category: 'Luxury', blurb: 'Helipad + submarine bay' },
  { id: 'movie', name: 'Blockbuster Sci-Fi Film', price: 220_000_000, glyph: '🎬', category: 'Mega', blurb: 'Practical effects only' },
  { id: 'skyscraper', name: 'Downtown Glass Tower', price: 950_000_000, glyph: '🏢', category: 'Real Estate', blurb: '72 stories of skyline' },
  { id: 'cruise', name: 'Ocean Mega-Liner', price: 1_400_000_000, glyph: '🚢', category: 'Mega', blurb: 'Built-in surf simulator' },
  { id: 'team', name: 'Pro Basketball Franchise', price: 3_600_000_000, glyph: '🏀', category: 'Mega', maxQty: 30, blurb: 'Arena lease included' },
  { id: 'mona-lisa', name: 'Renaissance Masterpiece', price: 860_000_000, glyph: '🖼️', category: 'Absurd', maxQty: 1, blurb: 'Wait—did the Louvre say yes?' },
  { id: 'moon-base', name: 'Lunar Research Outpost', price: 8_500_000_000, glyph: '🌙', category: 'Absurd', blurb: 'Crater view, pressurized dome' },
  { id: 'satellites', name: 'Global Fiber Ring', price: 4_200_000_000, glyph: '🛰️', category: 'Mega', blurb: '1ms latency worldwide' },
  { id: 'solar-farm', name: 'Desert Solar Array', price: 6_000_000_000, glyph: '☀️', category: 'Mega', blurb: 'Powers an entire coast' },
  { id: 'dino', name: 'Complete T-Rex Fossil', price: 32_000_000, glyph: '🦖', category: 'Absurd', maxQty: 5, blurb: 'Museum-grade centerpiece' },
  { id: 'space-station', name: 'Commercial Space Station', price: 12_000_000_000, glyph: '🚀', category: 'Absurd', blurb: 'Zero-G hotel & observatory' },
];
