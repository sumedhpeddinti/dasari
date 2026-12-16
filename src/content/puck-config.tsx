import type { ComponentConfig, Config, Fields, Slot } from '@puckeditor/core';
import { ColorField, MediaField } from '../admin/MediaField';
import {
  defaultFields, definitions, menuTypes, topTypes,
  type Appearance, type ContentItem, type EditableFields, type ImageField, type SiteData,
} from './model';
import { SiteBlock, SiteLayout } from './SiteBlocks';

type SectionFields = EditableFields & { entries?: Slot };
type PageFields = Omit<SiteData['root']['props'], 'sections'> & { sections: Slot };
type SiteConfig = Config<{ components: Record<string, SectionFields>; root: PageFields }>;

const appearanceLabels: Partial<Record<keyof Appearance, string>> = {
  background: 'Background', foreground: 'Text', navigation: 'Navigation background',
  navigationText: 'Navigation text', footer: 'Footer background', footerText: 'Footer text',
  accent: 'Button and accent color', buttonText: 'Button text',
  saucesBackground: 'Sauces panel background', drinksBackground: 'Drinks panel background',
  flavorsBackground: 'Flavors panel background',
};
const itemLabels: Record<string, string> = {
  name: 'Name', price: 'Price', calories: 'Calories', description: 'Description', badge: 'Badge',
  image: 'Photo', alt: 'Image description', href: 'Link destination', icon: 'Icon', tag: 'Label',
  included: 'Included with order', includes: 'What’s included',
};

function colorFields(keys: (keyof Appearance)[]): Fields<Appearance> {
  return Object.fromEntries(keys.map((key) => {
    const label = appearanceLabels[key] ?? key;
    return [key, {
      type: 'custom',
      render: ({ value, onChange, readOnly }: { value?: string; onChange: (value: string) => void; readOnly?: boolean }) => (
        <ColorField label={label} value={value} onChange={onChange} disabled={readOnly} />
      ),
    }];
  }));
}

function itemFields(keys: string[], isCombo: boolean): Fields<ContentItem> {
  const fields: Fields<ContentItem> = {
    id: { type: 'text', visible: false },
    name: { type: 'text', label: 'Name' },
  };
  for (const key of keys as (keyof ContentItem)[]) {
    const label = itemLabels[key] ?? key;
    switch (key) {
      case 'image':
        fields.image = {
          type: 'custom', label, render: ({ value, onChange, readOnly }) => (
            <MediaField simple value={{ src: value }} label="Photo" disabled={readOnly} onChange={(image) => onChange(image.src ?? '')} />
          ),
        };
        break;
      case 'description':
        fields.description = { type: 'textarea', label };
        break;
      case 'badge':
        fields.badge = isCombo ? { type: 'text', label } : {
          type: 'select', label,
          options: [{ label: 'None', value: '' }, { label: 'Vegetarian', value: 'V' }, { label: 'Vegan', value: 'VE' }, { label: 'Gluten free', value: 'GF' }],
        };
        break;
      case 'included':
        fields.included = { type: 'select', label, options: [{ label: 'Included', value: true }, { label: 'Extra', value: false }] };
        break;
      case 'includes':
        fields.includes = {
          type: 'custom', label, render: ({ value, onChange, readOnly }) => (
            <label className="admin-plain-field">{label}
              <textarea value={value?.join('\n') ?? ''} rows={3} disabled={readOnly} onChange={(event) => onChange(event.target.value.split('\n').slice(0, 24))} />
            </label>
          ),
        };
        break;
      default:
        fields[key] = { type: 'text', label };
    }
  }
  if (keys.includes('image')) {
    fields.alt ??= { type: 'text', label: 'Image description' };
    fields.x = { type: 'number', label: 'Crop left to right (%)', min: 0, max: 100 };
    fields.y = { type: 'number', label: 'Crop top to bottom (%)', min: 0, max: 100 };
  }
  fields.hidden = {
    type: 'select', label: 'Visibility',
    options: [{ label: 'Visible', value: false }, { label: 'Hidden', value: true }],
  };
  return fields;
}

function editingFields(type: string): Fields<Partial<EditableFields>> {
  const definition = definitions[type];
  const isRoot = type === 'site';
  const fields: Fields<Partial<EditableFields>> = {};
  if (!isRoot) fields.visible = {
    type: 'select', label: 'Show on website',
    options: [{ label: 'Show', value: true }, { label: 'Hide', value: false }],
  };
  if (definition.category) fields.category = {
    type: 'object', label: 'Menu category',
    objectFields: {
      label: { type: 'text', label: 'Category name' },
      anchor: { type: 'text', visible: false },
      ...(type === 'custom-category' ? { description: { type: 'textarea', label: 'Description' } } : {}),
    },
  };
  if (Object.keys(definition.items).length) fields.lists = {
    type: 'object', label: isRoot ? 'Navigation links' : 'Items',
    objectFields: Object.fromEntries(Object.entries(definition.items).map(([key, list]) => [key, {
      type: 'array', label: list.label, arrayFields: itemFields(list.fields, type === 'crispy-chicken-combos' && key === 'dishes'),
      getItemSummary: (item: ContentItem) => item.name || 'New item',
      defaultItemProps: () => ({ id: crypto.randomUUID(), name: '', hidden: false }),
      max: 160,
    }])),
  };
  if (Object.keys(definition.images).length) fields.images = {
    type: 'object', label: 'Photos & artwork',
    objectFields: Object.fromEntries(Object.entries(definition.images).map(([key, image]) => [key, {
      type: 'custom', label: image.label,
      render: ({ value, onChange, readOnly }: { value: ImageField; onChange: (image: ImageField) => void; readOnly?: boolean }) => (
        <MediaField value={value ?? {}} onChange={onChange} label={image.label} disabled={readOnly} />
      ),
    }])),
  };
  if (Object.keys(definition.copy).length) fields.copy = {
    type: 'object', label: isRoot ? 'Contact and site copy' : 'Text & links',
    objectFields: Object.fromEntries(Object.entries(definition.copy).map(([key, field]) => [key, {
      type: field.value.length > 90 && field.kind !== 'link' ? 'textarea' : 'text',
      label: field.label,
    }])),
  };
  const placement = [
    { label: 'Original position', value: 'default' }, { label: 'Left', value: 'left' },
    { label: 'Right', value: 'right' }, { label: 'Above the text', value: 'top' },
  ];
  const colors: (keyof Appearance)[] = isRoot
    ? ['background', 'foreground', 'navigation', 'navigationText', 'footer', 'footerText', 'accent', 'buttonText']
    : ['background', 'foreground'];
  if (type === 'curry-bowls') colors.push('accent', 'saucesBackground', 'drinksBackground');
  if (type === 'crispy-chicken-combos') colors.push('accent', 'flavorsBackground');
  fields.appearance = {
    type: 'object', label: 'Appearance',
    objectFields: {
      ...colorFields(colors),
      ...(['about', 'food-banner', 'rotisserie', 'curry-bowls', 'crispy-chicken-combos', 'photo-section'].includes(type) ? {
        placement: { type: 'select', label: 'Image placement', options: placement },
      } : {}),
      ...(type === 'curry-bowls' ? {
        extrasOrder: { type: 'select', label: 'Sauces and drinks order', options: [
          { label: 'Sauces first', value: 'sauces-first' }, { label: 'Drinks first', value: 'drinks-first' },
        ] },
      } : {}),
      ...(['hero', 'intro', 'about', 'photo-section'].includes(type) ? {
        alignment: { type: 'select', label: 'Text alignment', options: [
          { label: 'Original alignment', value: 'default' }, { label: 'Left', value: 'left' },
          { label: 'Centered', value: 'center' }, { label: 'Right', value: 'right' },
        ] },
      } : {}),
    },
  };
  return fields;
}

function makeComponent(type: string): ComponentConfig<SectionFields> {
  const fields = editingFields(type) as Fields<SectionFields>;
  if (type === 'menu') fields.entries = { type: 'slot', allow: menuTypes };
  const singleInstance = type !== 'photo-section' && type !== 'custom-category';
  return {
    label: definitions[type].title,
    fields,
    defaultProps: { ...defaultFields(type), ...(type === 'menu' ? { entries: [] } : {}) },
    permissions: { duplicate: !singleInstance },
    render: ({ id, entries: Entries, ...saved }) => (
      <SiteBlock type={type} id={id} fields={saved}>
        {Entries && <Entries minEmptyHeight={64} />}
      </SiteBlock>
    ),
  };
}

export const puckConfig: SiteConfig = {
  categories: {
    landing: { title: 'Landing page sections', defaultExpanded: true, components: topTypes },
    menu: { title: 'Menu sections', defaultExpanded: false, components: menuTypes },
  },
  components: Object.fromEntries([...topTypes, ...menuTypes].map((type) => [type, makeComponent(type)])),
  root: {
    label: 'Site settings',
    fields: { ...editingFields('site') as Fields<EditableFields>, sections: { type: 'slot', allow: topTypes } },
    defaultProps: { ...defaultFields('site'), sections: [], sectionOrderVersion: 2 },
    render: ({ sections: Sections, ...saved }) => (
      <SiteLayout fields={saved}><Sections minEmptyHeight={144} /></SiteLayout>
    ),
  },
};
