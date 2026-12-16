import { z } from 'zod';
import seed from './seed.json' with { type: 'json' };
import sectionOrder from './section-order.json' with { type: 'json' };

export const optionalUrl = z.string().max(2200).refine((value) => {
  if (!value) return true;
  if (value.includes('\\') || Array.from(value).some((char) => char.charCodeAt(0) <= 32 || char.charCodeAt(0) === 127)) return false;
  if (/^#[a-z0-9-_]+$/i.test(value)) return true;
  if (/^\/(?!\/)/.test(value)) return true;
  if (/^(mailto:[^@]+@[^@]+|tel:\+?[\d().-]+)$/i.test(value)) return true;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password;
  } catch {
    return false;
  }
}, 'Use an HTTPS link, a site path, or a page section such as #menu.');

const imageUrl = optionalUrl.refine((value) => !value || value.startsWith('/') || value.startsWith('https://'));
const position = z.number().min(0).max(100);
const color = z.string().regex(/^(#[0-9a-f]{6})?$/i);
const text = z.string().max(2000);
const identifier = z.string().min(1).max(150).regex(/^[a-z0-9_-]+$/i);

export const imageSchema = z.object({
  src: imageUrl.optional(),
  alt: z.string().max(320).optional(),
  x: position.optional(),
  y: position.optional(),
});

export const itemSchema = imageSchema.omit({ src: true }).extend({
  id: identifier,
  name: z.string().max(240),
  description: text.optional(),
  image: imageUrl.optional(),
  price: z.string().max(120).optional(),
  calories: z.string().max(120).optional(),
  badge: z.string().max(120).optional(),
  tag: z.string().max(120).optional(),
  icon: z.string().max(32).optional(),
  href: optionalUrl.optional(),
  included: z.boolean().optional(),
  includes: z.array(z.string().max(200)).max(24).optional(),
  hidden: z.boolean().optional(),
});

const uniqueItems = z.array(itemSchema).max(160).refine(
  (items) => new Set(items.map((item) => item.id)).size === items.length,
  'Each item must have a unique ID.',
);

const appearanceSchema = z.object({
  background: color.optional(),
  foreground: color.optional(),
  navigation: color.optional(),
  navigationText: color.optional(),
  footer: color.optional(),
  footerText: color.optional(),
  accent: color.optional(),
  buttonText: color.optional(),
  placement: z.enum(['default', 'left', 'right', 'top']).optional(),
  alignment: z.enum(['default', 'left', 'center', 'right']).optional(),
});

const editableFieldsSchema = z.object({
  copy: z.record(z.string(), z.string().max(2400)),
  images: z.record(z.string(), imageSchema),
  lists: z.record(z.string(), uniqueItems),
  appearance: appearanceSchema,
  category: z.object({
    label: z.string().max(120),
    description: text.optional(),
    anchor: z.string().max(100).regex(/^[a-z0-9-]*$/),
  }),
  visible: z.boolean(),
});

const component = z.object({
  type: identifier,
  props: editableFieldsSchema.extend({ id: identifier }),
});
const menuComponent = component.extend({
  props: component.shape.props.extend({ entries: z.array(component).max(35).optional() }),
});

export const siteDataSchema = z.object({
  root: z.object({ props: editableFieldsSchema.extend({ sections: z.array(menuComponent).max(45) }) }),
  content: z.array(z.never()).length(0),
}).superRefine((data, ctx) => {
  const seen = new Set<string>();
  const visibleTypes = new Set<string>();
  const categoryAnchors = new Set<string>(['menu', 'intro', 'popular', 'about', 'location', 'top']);
  for (const block of data.root.props.sections) {
    function add(blockToAdd: z.infer<typeof component>, allowed: string[]) {
      if (!allowed.includes(blockToAdd.type) || seen.has(blockToAdd.props.id)) {
        ctx.addIssue({ code: 'custom', message: 'A section has an invalid type or repeated identity.' });
      }
      seen.add(blockToAdd.props.id);
    }
    add(block, topTypes);
    if (block.props.visible && block.type !== 'photo-section') {
      if (visibleTypes.has(block.type)) ctx.addIssue({ code: 'custom', message: 'Show one ' + (definitions[block.type]?.title ?? block.type) + ' section at a time.' });
      visibleTypes.add(block.type);
    }
    if (block.type === 'menu') {
      for (const child of block.props.entries ?? []) {
        add(child, menuTypes);
        const anchor = categoryAnchor(child);
        if (anchor && child.props.visible && categoryAnchors.has(anchor)) {
          ctx.addIssue({ code: 'custom', message: 'A menu category has been added twice. Keep one visible copy, or use a new category block.' });
        }
        if (anchor && child.props.visible) categoryAnchors.add(anchor);
      }
    } else if (block.props.entries?.length) {
      ctx.addIssue({ code: 'custom', message: 'Menu categories must be inside the Menu section.' });
    }
  }
  for (const block of [{ type: 'site', props: data.root.props }, ...walkBlocks(data)]) {
    const fields = definitions[block.type]?.copy ?? {};
    for (const [key, value] of Object.entries(block.props.copy)) {
      if (fields[key]?.kind === 'link' && !optionalUrl.safeParse(value).success) {
        ctx.addIssue({ code: 'custom', message: 'Check the link in ' + (definitions[block.type]?.title ?? block.type) + '.' });
      }
    }
  }
  const embed = walkBlocks(data).find((block) => block.type === 'location')?.props.copy['map-embed-url'];
  if (embed && !safeMapEmbed(embed)) {
    ctx.addIssue({ code: 'custom', message: 'Use a Google Maps embed link from Google Maps → Share → Embed a map.' });
  }
});

export type EditableFields = z.infer<typeof editableFieldsSchema>;
export type ContentItem = z.infer<typeof itemSchema>;
export type ImageField = z.infer<typeof imageSchema>;
export type Appearance = z.infer<typeof appearanceSchema>;
export type SiteData = z.infer<typeof siteDataSchema>;
export type BlockData = z.infer<typeof menuComponent>;

type CopyField = { label: string; value: string; kind: string };
type ListField = { label: string; fields: string[]; rows: ContentItem[] };
type Definition = {
  title: string;
  category?: string;
  copy: Record<string, CopyField>;
  images: Record<string, ImageField & { label: string }>;
  items: Record<string, ListField>;
};

export const definitions: Record<string, Definition> = seed;
const emptyDefinition = { copy: {}, images: {}, items: {} };
Object.assign(definitions, {
  'photo-section': {
    ...emptyDefinition, title: 'Photo & text',
    copy: {
      heading: { label: 'Heading', value: 'Our restaurant', kind: 'text' },
      body: { label: 'Text', value: '', kind: 'text' },
      action: { label: 'Button label', value: '', kind: 'text' },
      link: { label: 'Button link', value: '', kind: 'link' },
    },
    images: { photo: { label: 'Section image', src: '', alt: '' } },
  },
  'custom-category': {
    ...emptyDefinition, title: 'New category', category: 'New category',
    items: { dishes: { label: 'Dishes', fields: ['name', 'description', 'price', 'image', 'calories', 'badge'], rows: [] } },
  },
});

export const topTypes = [...sectionOrder.top, 'photo-section'];
export const menuTypes = [...sectionOrder.menu, 'custom-category'];

export function defaultFields(type: string): EditableFields {
  const definition = definitions[type];
  return {
    copy: Object.fromEntries(Object.entries(definition.copy).map(([key, value]) => [key, value.value])),
    images: Object.fromEntries(Object.entries(definition.images).map(([key, { src, alt }]) => [key, { src, alt }])),
    lists: Object.fromEntries(Object.entries(definition.items).map(([key, value]) => [key, value.rows])),
    appearance: {},
    category: { label: definition.category ?? '', anchor: definition.category && type !== 'custom-category' ? type : '' },
    visible: true,
  };
}

export function defaultSite(): SiteData {
  function section(type: string): BlockData {
    return {
      type,
      props: {
        ...defaultFields(type), id: type,
        ...(type === 'menu' ? { entries: sectionOrder.menu.map(section) } : {}),
      },
    };
  }
  return { content: [], root: { props: { ...defaultFields('site'), sections: sectionOrder.top.map(section) } } };
}

export function walkBlocks(data: SiteData): BlockData[] {
  return data.root.props.sections.flatMap((block) => [block, ...(block.props.entries ?? [])]);
}

export function categoryAnchor(block: Pick<BlockData, 'type' | 'props'>) {
  if (block.type === 'custom-category') return 'category-' + block.props.id.toLowerCase().replace(/_/g, '-').slice(0, 100);
  return block.props.category.anchor;
}

export function safeMapEmbed(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && ['www.google.com', 'maps.google.com'].includes(url.hostname)
      && url.pathname.startsWith('/maps/embed') && !url.username && !url.password ? url.href : undefined;
  } catch {
    return undefined;
  }
}

export function imageProps(image: ImageField | ContentItem = {}) {
  const src = 'id' in image ? image.image : image.src;
  return {
    src: src || undefined,
    alt: image.alt || '',
    hidden: !src,
    style: image.x != null || image.y != null ? { objectPosition: (image.x ?? 50) + '% ' + (image.y ?? 50) + '%' } : undefined,
  };
}
