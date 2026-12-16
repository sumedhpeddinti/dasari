import { randomUUID } from 'node:crypto';
import {
  alignmentOptions, appearanceLabels, badgeOptions, colorKeys, extrasOrderOptions, freeTextBadge,
  hasAlignment, hasExtrasOrder, hasPlacement, itemLabels, placementOptions, themeDefaults, type ColorKey,
} from '../src/content/editable-options.js';
import {
  defaultFields, definitions, menuTypes, siteDataSchema, topTypes,
  type BlockData, type ContentItem, type EditableFields, type ImageField, type SiteData,
} from '../src/content/model.js';
import { HttpError, readSite, saveSite, WriteConflict, type SavedSite } from './storage.js';

// Everything the MCP tools read and change, using the same rules as the /admin editor.

export type Located = {
  id: string;
  type: string;
  props: EditableFields;
  siblings: BlockData[] | null;
  index: number;
  inMenu: boolean;
};

const repeatable = (type: string) => type === 'photo-section' || type === 'custom-category';
const short = (value: unknown) => {
  const text = typeof value === 'string' ? value : JSON.stringify(value ?? '');
  return text.length > 90 ? text.slice(0, 87) + '…' : text;
};

export function title(type: string) {
  return definitions[type]?.title ?? type;
}

export function locate(data: SiteData, id: string): Located {
  if (id === 'site') return { id, type: 'site', props: data.root.props, siblings: null, index: -1, inMenu: false };
  const top = data.root.props.sections;
  const index = top.findIndex((block) => block.props.id === id);
  if (index >= 0) return { id, type: top[index].type, props: top[index].props, siblings: top, index, inMenu: false };
  for (const block of top) {
    const entries = block.props.entries;
    const child = entries?.findIndex((entry) => entry.props.id === id) ?? -1;
    if (entries && child >= 0) return { id, type: entries[child].type, props: entries[child].props, siblings: entries, index: child, inMenu: true };
  }
  throw new HttpError(404, 'There is no section "' + id + '". Use get_site_overview to see the section IDs.');
}

function textValue(type: string, props: EditableFields, key: string) {
  return props.copy[key] ?? definitions[type].copy[key]?.value ?? '';
}

function imageValue(type: string, props: EditableFields, key: string): ImageField {
  const fallback = definitions[type].images[key];
  return props.images[key] ?? { src: fallback?.src, alt: fallback?.alt };
}

function listRows(type: string, props: EditableFields, key: string): ContentItem[] {
  return props.lists[key] ?? definitions[type].items[key]?.rows ?? [];
}

function editableList(type: string, props: EditableFields, key: string) {
  if (!definitions[type].items[key]) {
    const lists = Object.keys(definitions[type].items);
    throw new HttpError(400, title(type) + ' has ' + (lists.length ? 'the lists: ' + lists.join(', ') : 'no lists') + '.');
  }
  props.lists[key] ??= structuredClone(definitions[type].items[key].rows);
  return props.lists[key];
}

export function colours(type: string, props: EditableFields) {
  return Object.fromEntries(colorKeys(type).map((key) => {
    const custom = props.appearance[key] || null;
    return [key, {
      label: appearanceLabels[key],
      showing: custom ?? themeDefaults[type]?.[key] ?? null,
      source: custom ? 'custom colour' : 'theme default',
    }];
  }));
}

function itemFieldNames(type: string, list: string) {
  const fields = definitions[type].items[list]?.fields ?? [];
  return ['name', ...fields.filter((field) => field !== 'name'), ...(fields.includes('image') ? ['alt', 'x', 'y'] : []), 'hidden'];
}

function layout(type: string, props: EditableFields) {
  const appearance = props.appearance;
  return {
    ...(hasPlacement(type) ? { image_placement: { value: appearance.placement ?? 'default', options: placementOptions.map(({ value }) => value) } } : {}),
    ...(hasAlignment(type) ? { text_alignment: { value: appearance.alignment ?? 'default', options: alignmentOptions.map(({ value }) => value) } } : {}),
    ...(hasExtrasOrder(type) ? { extras_order: { value: appearance.extrasOrder ?? 'sauces-first', options: extrasOrderOptions.map(({ value }) => value) } } : {}),
  };
}

function summary(type: string, id: string, props: EditableFields) {
  const definition = definitions[type];
  const lists = Object.fromEntries(Object.keys(definition.items).map((key) => [key, listRows(type, props, key).length]));
  const photos = Object.keys(definition.images).filter((key) => imageValue(type, props, key).src).length
    + Object.keys(definition.items).reduce((count, key) => count + listRows(type, props, key).filter((item) => item.image).length, 0);
  return {
    id, type, title: definition.title,
    ...(type === 'site' ? {} : { visible: props.visible }),
    ...(definition.category ? { menu_category_name: props.category.label } : {}),
    ...(Object.keys(lists).length ? { list_items: lists } : {}),
    photos,
    colours: Object.fromEntries(Object.entries(colours(type, props)).map(([key, value]) => [key, value.showing + (value.source === 'custom colour' ? ' (custom)' : '')])),
  };
}

export function draftStatus(state: SavedSite) {
  return {
    unpublished_changes: JSON.stringify(state.draft) !== JSON.stringify(state.published),
    draft_saved_at: state.draftAt, published_at: state.publishedAt,
  };
}

export function overview(state: SavedSite) {
  const data = state.draft;
  const present = new Set(data.root.props.sections.flatMap((block) => [block.type, ...(block.props.entries ?? []).map((entry) => entry.type)]));
  const addable = (types: string[]) => types.filter((type) => repeatable(type) || !present.has(type))
    .map((type) => ({ type, title: title(type) }));
  return {
    revision: state.revision,
    draft: draftStatus(state),
    site_wide: summary('site', 'site', data.root.props),
    sections_in_page_order: data.root.props.sections.map((block, index) => ({
      position: index + 1, ...summary(block.type, block.props.id, block.props),
      ...(block.props.entries ? {
        menu_categories_in_order: block.props.entries.map((entry, child) => ({ position: child + 1, ...summary(entry.type, entry.props.id, entry.props) })),
      } : {}),
    })),
    sections_you_can_add: { page: addable(topTypes), menu: addable(menuTypes) },
    notes: 'Use get_section with an ID for every text, photo, list item, colour and layout setting. "site" holds the header, footer, contact details and site-wide colours. Colours are hex codes; "theme default" is the colour the design uses when no custom colour is set.',
  };
}

export function sectionDetail(data: SiteData, id: string) {
  const section = locate(data, id);
  const { type, props } = section;
  const definition = definitions[type];
  return {
    id, type, title: definition.title,
    ...(type === 'site' ? {} : {
      visible: props.visible,
      position: section.index + 1, placed_in: section.inMenu ? 'menu' : 'page',
    }),
    ...(definition.category ? {
      menu_category: { name: props.category.label, ...(type === 'custom-category' ? { description: props.category.description ?? '' } : {}) },
    } : {}),
    text: Object.entries(definition.copy).map(([key, field]) => ({
      key, label: field.label, kind: field.kind, value: textValue(type, props, key),
    })),
    images: Object.entries(definition.images).map(([key, field]) => {
      const image = imageValue(type, props, key);
      return {
        key, slot_id: [id, 'image', key].join(':'), label: field.label, photo: image.src || null, alt: image.alt ?? '',
        ...(image.x != null || image.y != null ? { crop_x: image.x ?? 50, crop_y: image.y ?? 50 } : {}),
      };
    }),
    lists: Object.entries(definition.items).map(([key, list]) => ({
      key, label: list.label,
      item_fields: Object.fromEntries(itemFieldNames(type, key).map((field) => [field, itemLabels[field] ?? (
        field === 'x' ? 'Photo crop left to right (0-100)' : field === 'y' ? 'Photo crop top to bottom (0-100)' : field === 'hidden' ? 'Hidden from the website' : field
      )])),
      ...(itemFieldNames(type, key).includes('badge') && !freeTextBadge(type, key)
        ? { badge_options: badgeOptions.map(({ label, value }) => ({ label, value })) } : {}),
      items: listRows(type, props, key).map((item) => ({
        ...item, ...(item.image ? { image_slot_id: [id, 'item', key, item.id].join(':') } : {}),
      })),
    })),
    colours: colours(type, props),
    layout: layout(type, props),
  };
}

// Section edits

const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;
export function normalizeColour(value: string) {
  const trimmed = value.trim();
  if (!trimmed || trimmed.toLowerCase() === 'default') return '';
  if (!hex.test(trimmed)) throw new HttpError(400, 'Use a hex colour such as #c85a28, or "default" to restore the theme colour.');
  const digits = trimmed.slice(1);
  return '#' + (digits.length === 3 ? digits.split('').map((digit) => digit + digit).join('') : digits).toLowerCase();
}

export type SectionEdit = {
  visible?: boolean;
  menu_category_name?: string;
  menu_category_description?: string;
  text?: Record<string, string>;
  images?: Record<string, { photo?: string; alt?: string; crop_x?: number; crop_y?: number }>;
  colours?: Record<string, string>;
  layout?: { image_placement?: string; text_alignment?: string; extras_order?: string };
};

export function editSection(data: SiteData, id: string, edit: SectionEdit) {
  const { type, props } = locate(data, id);
  const definition = definitions[type];
  const changed: string[] = [];
  if (edit.visible !== undefined) {
    if (type === 'site') throw new HttpError(400, 'The site-wide settings cannot be hidden.');
    props.visible = edit.visible;
    changed.push(edit.visible ? 'shown' : 'hidden');
  }
  if (edit.menu_category_name !== undefined || edit.menu_category_description !== undefined) {
    if (!definition.category) throw new HttpError(400, definition.title + ' is not a menu category.');
    if (edit.menu_category_name !== undefined) props.category.label = edit.menu_category_name;
    if (edit.menu_category_description !== undefined) {
      if (type !== 'custom-category') throw new HttpError(400, 'Only categories added later have a description field.');
      props.category.description = edit.menu_category_description;
    }
    changed.push('menu category');
  }
  for (const [key, value] of Object.entries(edit.text ?? {})) {
    if (!definition.copy[key]) {
      throw new HttpError(400, 'Text key "' + key + '" is not in ' + definition.title + '. Use get_section to see its text keys.');
    }
    props.copy[key] = value;
    changed.push(definition.copy[key].label);
  }
  for (const [key, value] of Object.entries(edit.images ?? {})) {
    if (!definition.images[key]) {
      throw new HttpError(400, 'Image key "' + key + '" is not in ' + definition.title + '. Use get_section to see its images.');
    }
    const image = { ...imageValue(type, props, key) };
    if (value.photo !== undefined) {
      if (value.photo && !value.photo.startsWith('/')) {
        throw new HttpError(400, 'To use a new photo, call replace_image_in_draft. Here you can reuse a photo path already on the site, or "" to remove the photo.');
      }
      image.src = value.photo;
    }
    if (value.alt !== undefined) image.alt = value.alt;
    if (value.crop_x !== undefined) image.x = value.crop_x;
    if (value.crop_y !== undefined) image.y = value.crop_y;
    props.images[key] = image;
    changed.push(definition.images[key].label);
  }
  const allowedColours = colorKeys(type);
  for (const [key, value] of Object.entries(edit.colours ?? {})) {
    if (!allowedColours.includes(key as ColorKey)) {
      throw new HttpError(400, definition.title + ' colours are: ' + allowedColours.join(', ') + '.');
    }
    const colour = normalizeColour(value);
    if (colour) props.appearance[key as ColorKey] = colour;
    else delete props.appearance[key as ColorKey];
    changed.push(appearanceLabels[key as ColorKey] + ' colour');
  }
  const options = layout(type, props);
  for (const [key, value] of Object.entries(edit.layout ?? {})) {
    const option = options[key as keyof typeof options];
    if (!option) throw new HttpError(400, definition.title + ' has no "' + key + '" setting.');
    if (!option.options.includes(value as never)) throw new HttpError(400, key + ' must be one of: ' + option.options.join(', ') + '.');
    if (key === 'image_placement') props.appearance.placement = value as never;
    if (key === 'text_alignment') props.appearance.alignment = value as never;
    if (key === 'extras_order') props.appearance.extrasOrder = value as never;
    changed.push(key.replace('_', ' '));
  }
  if (!changed.length) throw new HttpError(400, 'Say what to change in this section.');
  return { section: definition.title, changed };
}

function insertAt(list: BlockData[] | ContentItem[], item: never, afterId: string | undefined, idOf: (entry: never) => string) {
  if (afterId === undefined) return void list.push(item);
  if (afterId === 'start') return void list.unshift(item);
  const index = (list as never[]).findIndex((entry) => idOf(entry) === afterId);
  if (index < 0) throw new HttpError(404, 'There is nothing with ID "' + afterId + '" to place it after.');
  list.splice(index + 1, 0, item);
}

export function addSection(data: SiteData, type: string, afterId?: string, name?: string) {
  if (!topTypes.includes(type) && !menuTypes.includes(type)) {
    throw new HttpError(400, 'Unknown section type. Use one listed in get_site_overview → sections_you_can_add.');
  }
  const existing = data.root.props.sections.flatMap((block) => [block, ...(block.props.entries ?? [])]).find((block) => block.type === type);
  if (existing && !repeatable(type)) {
    throw new HttpError(409, title(type) + ' already exists (ID "' + existing.props.id + '"). Show or edit it with update_section_in_draft.');
  }
  let siblings = data.root.props.sections;
  if (menuTypes.includes(type)) {
    const menu = data.root.props.sections.find((block) => block.type === 'menu');
    if (!menu) throw new HttpError(400, 'Add the Menu section first; menu categories go inside it.');
    siblings = menu.props.entries ??= [];
  }
  const id = repeatable(type) ? type + '-' + randomUUID().slice(0, 8) : type;
  const block: BlockData = { type, props: { ...defaultFields(type), id, ...(type === 'menu' ? { entries: [] } : {}) } };
  if (name !== undefined) {
    if (!definitions[type].category) throw new HttpError(400, 'Only menu categories take a name here. Set headings with update_section_in_draft.');
    block.props.category.label = name;
  }
  insertAt(siblings, block as never, afterId, (entry: BlockData) => entry.props.id);
  return { added: title(type), section_id: id };
}

export function removeSection(data: SiteData, id: string) {
  const section = locate(data, id);
  if (!section.siblings) throw new HttpError(400, 'The site-wide settings cannot be removed.');
  section.siblings.splice(section.index, 1);
  return { removed: title(section.type), section_id: id };
}

export function moveSection(data: SiteData, id: string, afterId: string) {
  const section = locate(data, id);
  if (!section.siblings) throw new HttpError(400, 'The site-wide settings have no position.');
  if (afterId === id) throw new HttpError(400, 'Choose a different section to place it after.');
  if (afterId !== 'start' && !section.siblings.some((block) => block.props.id === afterId)) {
    throw new HttpError(400, section.inMenu ? 'Menu categories can only move among other menu categories.' : 'Page sections can only move among other page sections.');
  }
  const [block] = section.siblings.splice(section.index, 1);
  insertAt(section.siblings, block as never, afterId, (entry: BlockData) => entry.props.id);
  return { moved: title(section.type), order: section.siblings.map((entry) => entry.props.id) };
}

// List items (dishes, sauces, drinks, flavors, navigation links …)

export type ItemInput = Partial<Omit<ContentItem, 'id'>>;

function findList(type: string, props: EditableFields, list: string | undefined, itemId?: string) {
  if (list) return list;
  const keys = Object.keys(definitions[type].items);
  if (itemId) {
    const match = keys.find((key) => listRows(type, props, key).some((item) => item.id === itemId));
    if (match) return match;
    throw new HttpError(404, 'This item is not in ' + title(type) + '. Use find_items or get_section to get its current ID.');
  }
  if (keys.length === 1) return keys[0];
  throw new HttpError(400, 'Choose a list in ' + title(type) + ': ' + keys.join(', ') + '.');
}

function applyItem(type: string, list: string, item: ContentItem, changes: ItemInput) {
  const allowed = itemFieldNames(type, list);
  for (const [field, value] of Object.entries(changes)) {
    if (value === undefined) continue;
    if (!allowed.includes(field)) {
      throw new HttpError(400, 'Items in this list have the fields: ' + allowed.join(', ') + '.');
    }
    if (field === 'badge' && !freeTextBadge(type, list) && !badgeOptions.some((option) => option.value === value)) {
      throw new HttpError(400, 'Badge must be one of: "" (none), V (vegetarian), VE (vegan), GF (gluten free).');
    }
    if (field === 'image' && typeof value === 'string' && value && !value.startsWith('/')) {
      throw new HttpError(400, 'To use a new photo, call replace_image_in_draft with the item’s image_slot_id.');
    }
    (item as Record<string, unknown>)[field] = value;
  }
}

export function addItem(data: SiteData, sectionId: string, list: string | undefined, fields: ItemInput, afterId?: string) {
  const { type, props } = locate(data, sectionId);
  const key = findList(type, props, list);
  const rows = editableList(type, props, key);
  if (!fields.name?.trim()) throw new HttpError(400, 'Give the new item a name.');
  const item: ContentItem = { id: randomUUID(), name: '', hidden: false };
  applyItem(type, key, item, fields);
  insertAt(rows, item as never, afterId, (entry: ContentItem) => entry.id);
  return { added: item, section: title(type), list: key };
}

export function updateItem(data: SiteData, sectionId: string, list: string | undefined, itemId: string, changes: ItemInput) {
  const { type, props } = locate(data, sectionId);
  const key = findList(type, props, list, itemId);
  const item = editableList(type, props, key).find((row) => row.id === itemId);
  if (!item) throw new HttpError(404, 'This item is no longer there. Find it again with find_items.');
  if (!Object.values(changes).some((value) => value !== undefined)) throw new HttpError(400, 'Say which field to change.');
  applyItem(type, key, item, changes);
  return { item, section: title(type), list: key };
}

export function removeItem(data: SiteData, sectionId: string, list: string | undefined, itemId: string) {
  const { type, props } = locate(data, sectionId);
  const key = findList(type, props, list, itemId);
  const rows = editableList(type, props, key);
  const index = rows.findIndex((row) => row.id === itemId);
  if (index < 0) throw new HttpError(404, 'This item is no longer there. Find it again with find_items.');
  const [removed] = rows.splice(index, 1);
  return { removed: removed.name, section: title(type), list: key };
}

export function moveItem(data: SiteData, sectionId: string, list: string | undefined, itemId: string, afterId: string) {
  const { type, props } = locate(data, sectionId);
  const key = findList(type, props, list, itemId);
  const rows = editableList(type, props, key);
  const index = rows.findIndex((row) => row.id === itemId);
  if (index < 0) throw new HttpError(404, 'This item is no longer there. Find it again with find_items.');
  if (afterId === itemId) throw new HttpError(400, 'Choose a different item to place it after.');
  const [item] = rows.splice(index, 1);
  try {
    insertAt(rows, item as never, afterId, (entry: ContentItem) => entry.id);
  } catch (error) {
    rows.splice(index, 0, item);
    throw error;
  }
  return { moved: item.name, order: rows.map((row) => row.name) };
}

export function allItems(data: SiteData) {
  const blocks: { id: string; type: string; props: EditableFields }[] = [
    { id: 'site', type: 'site', props: data.root.props },
    ...data.root.props.sections.flatMap((block) => [block, ...(block.props.entries ?? [])])
      .map((block) => ({ id: block.props.id, type: block.type, props: block.props })),
  ];
  return blocks.flatMap(({ id, type, props }) => Object.entries(definitions[type].items).flatMap(([key, list]) =>
    listRows(type, props, key).map((item) => ({
      section_id: id, section: title(type), list: key, list_label: list.label, item,
    }))));
}

// Draft changes

function blockIndex(data: SiteData) {
  const blocks = new Map<string, { type: string; props: EditableFields }>([['site', { type: 'site', props: data.root.props }]]);
  for (const block of data.root.props.sections) {
    blocks.set(block.props.id, block);
    for (const entry of block.props.entries ?? []) blocks.set(entry.props.id, entry);
  }
  return blocks;
}

export function draftChanges(published: SiteData, draft: SiteData) {
  const changes: string[] = [];
  const before = blockIndex(published);
  const after = blockIndex(draft);
  const name = (id: string, type: string) => {
    const block = after.get(id) ?? before.get(id);
    return title(type) + (repeatable(type) ? ' “' + (block?.props.category.label || block?.props.copy.heading || id) + '”' : '');
  };
  const compare = (label: string, a: unknown, b: unknown) => {
    if (JSON.stringify(a ?? '') !== JSON.stringify(b ?? '')) changes.push(label + ': ' + short(a) + ' → ' + short(b));
  };
  for (const [id, next] of after) {
    const prior = before.get(id);
    const label = name(id, next.type);
    if (!prior) {
      changes.push('Added section ' + label);
      continue;
    }
    const definition = definitions[next.type];
    if (id !== 'site' && prior.props.visible !== next.props.visible) changes.push(label + ': ' + (next.props.visible ? 'shown' : 'hidden'));
    compare(label + ' › menu category name', prior.props.category.label, next.props.category.label);
    compare(label + ' › menu category description', prior.props.category.description, next.props.category.description);
    for (const [key, field] of Object.entries(definition.copy)) {
      compare(label + ' › ' + field.label, textValue(next.type, prior.props, key), textValue(next.type, next.props, key));
    }
    for (const [key, field] of Object.entries(definition.images)) {
      const [a, b] = [imageValue(next.type, prior.props, key), imageValue(next.type, next.props, key)];
      const image = label + ' › image “' + short(field.label) + '”';
      compare(image + ' photo', a.src, b.src);
      compare(image + ' description', a.alt, b.alt);
      compare(image + ' crop', a.x != null || a.y != null ? (a.x ?? 50) + '% ' + (a.y ?? 50) + '%' : 'centre', b.x != null || b.y != null ? (b.x ?? 50) + '% ' + (b.y ?? 50) + '%' : 'centre');
    }
    for (const key of colorKeys(next.type)) {
      compare(label + ' › ' + appearanceLabels[key] + ' colour', prior.props.appearance[key] || 'theme default', next.props.appearance[key] || 'theme default');
    }
    compare(label + ' › image placement', prior.props.appearance.placement || 'default', next.props.appearance.placement || 'default');
    compare(label + ' › text alignment', prior.props.appearance.alignment || 'default', next.props.appearance.alignment || 'default');
    compare(label + ' › sauces and drinks order', prior.props.appearance.extrasOrder || 'sauces-first', next.props.appearance.extrasOrder || 'sauces-first');
    for (const [key, list] of Object.entries(definition.items)) {
      const oldRows = listRows(next.type, prior.props, key);
      const newRows = listRows(next.type, next.props, key);
      for (const row of newRows) {
        const old = oldRows.find((candidate) => candidate.id === row.id);
        if (!old) {
          changes.push(label + ' › ' + list.label + ': added ' + row.name);
          continue;
        }
        for (const field of new Set([...Object.keys(old), ...Object.keys(row)])) {
          if (field === 'id') continue;
          compare(label + ' › ' + list.label + ' › ' + (old.name || row.name) + ' › ' + (itemLabels[field] ?? field),
            old[field as keyof ContentItem], row[field as keyof ContentItem]);
        }
      }
      for (const row of oldRows) if (!newRows.some((candidate) => candidate.id === row.id)) changes.push(label + ' › ' + list.label + ': removed ' + row.name);
      const order = (rows: ContentItem[]) => rows.map((row) => row.id).filter((rowId) => oldRows.some((row) => row.id === rowId) && newRows.some((row) => row.id === rowId)).join();
      if (order(oldRows) !== order(newRows)) changes.push(label + ' › ' + list.label + ': order changed');
    }
  }
  for (const [id, prior] of before) if (!after.has(id)) changes.push('Removed section ' + name(id, prior.type));
  const order = (data: SiteData, inMenu: boolean) => (inMenu
    ? data.root.props.sections.flatMap((block) => block.props.entries ?? [])
    : data.root.props.sections).map((block) => block.props.id).filter((id) => before.has(id) && after.has(id)).join();
  if (order(published, false) !== order(draft, false)) changes.push('Page section order changed');
  if (order(published, true) !== order(draft, true)) changes.push('Menu category order changed');
  return changes;
}

// Saving

export async function changeDraft(revision: string | undefined, change: (draft: SiteData) => Record<string, unknown>) {
  const { state } = await readSite();
  if (revision && revision !== state.revision) throw new WriteConflict();
  const draft = structuredClone(state.draft);
  const result = change(draft);
  const checked = siteDataSchema.safeParse(draft);
  if (!checked.success) {
    const issue = checked.error.issues[0];
    throw new HttpError(400, issue?.code === 'custom' ? issue.message
      : 'That change is not valid (' + (issue?.path.join(' › ') ?? 'draft') + ': ' + (issue?.message ?? 'invalid') + ').');
  }
  const saved = await saveSite(checked.data, state.revision, false);
  return {
    status: 'draft_saved', ...result, revision: saved.revision,
    next_step: 'Saved to the draft only; the live website is unchanged. Review it in /admin, or publish with publish_draft when the owner asks.',
  };
}
