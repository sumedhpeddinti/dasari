// Which style and item settings each section offers. Shared by the admin editor and the MCP tools.

export const appearanceLabels = {
  background: 'Background', foreground: 'Text', navigation: 'Navigation background',
  navigationText: 'Navigation text', footer: 'Footer background', footerText: 'Footer text',
  accent: 'Button and accent color', buttonText: 'Button text',
  saucesBackground: 'Sauces panel background', drinksBackground: 'Drinks panel background',
  flavorsBackground: 'Flavors panel background',
} as const;

export type ColorKey = keyof typeof appearanceLabels;

export function colorKeys(type: string): ColorKey[] {
  if (type === 'site') return ['background', 'foreground', 'navigation', 'navigationText', 'footer', 'footerText', 'accent', 'buttonText'];
  const keys: ColorKey[] = ['background', 'foreground'];
  if (type === 'curry-bowls') keys.push('accent', 'saucesBackground', 'drinksBackground');
  if (type === 'crispy-chicken-combos') keys.push('accent', 'flavorsBackground');
  return keys;
}

export const placementOptions = [
  { label: 'Original position', value: 'default' }, { label: 'Left', value: 'left' },
  { label: 'Right', value: 'right' }, { label: 'Above the text', value: 'top' },
] as const;
export const alignmentOptions = [
  { label: 'Original alignment', value: 'default' }, { label: 'Left', value: 'left' },
  { label: 'Centered', value: 'center' }, { label: 'Right', value: 'right' },
] as const;
export const extrasOrderOptions = [
  { label: 'Sauces first', value: 'sauces-first' }, { label: 'Drinks first', value: 'drinks-first' },
] as const;

export const hasPlacement = (type: string) => ['about', 'food-banner', 'rotisserie', 'curry-bowls', 'crispy-chicken-combos', 'photo-section'].includes(type);
export const hasAlignment = (type: string) => ['hero', 'intro', 'about', 'photo-section'].includes(type);
export const hasExtrasOrder = (type: string) => type === 'curry-bowls';

export const itemLabels: Record<string, string> = {
  name: 'Name', price: 'Price', calories: 'Calories', description: 'Description', badge: 'Badge',
  image: 'Photo', alt: 'Image description', href: 'Link destination', icon: 'Icon', tag: 'Label',
  included: 'Included with order', includes: 'What’s included',
};

export const badgeOptions = [
  { label: 'None', value: '' }, { label: 'Vegetarian', value: 'V' }, { label: 'Vegan', value: 'VE' }, { label: 'Gluten free', value: 'GF' },
] as const;

// Combo badges are free text; other dish badges use the dietary options above.
export const freeTextBadge = (type: string, list: string) => type === 'crispy-chicken-combos' && list === 'dishes';

// Colours each section shows when no custom colour is set, measured from the published site.
export const themeDefaults: Record<string, Partial<Record<ColorKey, string>>> = {
  site: { background: '#f4efe6', foreground: '#1a251c', navigation: '#07130b', navigationText: '#fff8ef', footer: '#07130b', footerText: '#f7f1e7', accent: '#c85a28', buttonText: '#fff8ef' },
  hero: { background: '#07130b', foreground: '#fff8ef' },
  highlights: { background: '#ffffff', foreground: '#0d1e13' },
  'curry-bowls': { background: '#f4efe6', foreground: '#202d24', accent: '#8b432d', saucesBackground: '#f4efe6', drinksBackground: '#f4efe6' },
  intro: { background: '#f4efe6', foreground: '#0d1e13' },
  popular: { background: '#07130b', foreground: '#f4efe6' },
  menu: { background: '#f4efe6', foreground: '#202d24' },
  about: { background: '#e8dfd1', foreground: '#0d1e13' },
  location: { background: '#ffffff', foreground: '#0d1e13' },
  'crispy-chicken-combos': { background: '#f4efe6', foreground: '#202d24', accent: '#8b432d', flavorsBackground: '#f4efe6' },
  'chef-select': { background: '#f4efe6', foreground: '#0d1e13' },
  'food-banner': { background: '#452618', foreground: '#fff8ef' },
  'street-snacks': { background: '#f4efe6', foreground: '#0d1e13' },
  rotisserie: { background: '#07130b', foreground: '#f4efe6' },
  'family-meals': { background: '#f4efe6', foreground: '#0d1e13' },
  'lentils-and-masalas': { background: '#f4efe6', foreground: '#0d1e13' },
  'sides-and-extras': { background: '#f4efe6', foreground: '#0d1e13' },
  beverages: { background: '#f4efe6', foreground: '#0d1e13' },
  'photo-section': { background: '#f4efe6', foreground: '#1a251c' },
  'custom-category': { background: '#f4efe6', foreground: '#0d1e13' },
};
