import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { definitions, type ContentItem, type EditableFields, type SiteData } from '../src/content/model.js';
import { decodeImage, fetchChatImage, fetchPublicImage, saveImage } from './images.js';
import { authorizedMcp, mcpChallenge, mcpScope } from './oauth.js';
import {
  addItem, addSection, allItems, changeDraft, draftChanges, draftStatus, editSection, locate,
  moveItem, moveSection, overview, removeItem, removeSection, sectionDetail, updateItem,
} from './site-editor.js';
import { HttpError, readSite, saveSite, WriteConflict } from './storage.js';

const labels = { securitySchemes: [{ type: 'oauth2', scopes: [mcpScope] }] };
const file = z.object({
  download_url: z.string().url(),
  file_id: z.string().min(1),
  mime_type: z.string().optional(),
  file_name: z.string().optional(),
}).strict();

const read = { readOnlyHint: true, destructiveHint: false, openWorldHint: false };
const draftEdit = { readOnlyHint: false, destructiveHint: false, openWorldHint: false, idempotentHint: false };
const draftRemoval = { readOnlyHint: false, destructiveHint: true, openWorldHint: false, idempotentHint: false };

const revision = z.string().min(1).optional()
  .describe('The revision from your last read or edit. If the draft changed since, the edit is refused so nothing is overwritten.');
const sectionId = z.string().min(1).max(160).describe('Section ID from get_site_overview, or "site" for the header, footer and contact details.');
const listKey = z.string().max(120).optional().describe('List key from get_section, such as "dishes". Optional when the section has one list or the item ID is given.');
const after = z.string().max(160).optional().describe('Place it after this ID, or "start" for first. Leave out to place it last.');
const crop = z.number().min(0).max(100);
const offset = z.number().int().min(0).default(0);
const pageSize = 100;
const page = <T>(items: T[], start: number) => ({
  matches: items.slice(start, start + pageSize), total: items.length,
  next_offset: start + pageSize < items.length ? start + pageSize : null,
});

const itemFields = {
  name: z.string().max(240).optional(),
  description: z.string().max(2000).optional(),
  price: z.string().max(120).optional(),
  calories: z.string().max(120).optional(),
  badge: z.string().max(120).optional().describe('For dishes: "" none, "V" vegetarian, "VE" vegan, "GF" gluten free. Combos take free text.'),
  tag: z.string().max(120).optional(),
  icon: z.string().max(32).optional(),
  href: z.string().max(2200).optional().describe('Link: https://…, a site path such as /admin, #menu, tel:+1… or mailto:…'),
  image: z.string().max(2200).optional().describe('Reuse a photo path already on the site, or "" to remove. New photos: replace_image_in_draft.'),
  alt: z.string().max(320).optional(),
  x: crop.optional().describe('Photo crop, left to right (0-100).'),
  y: crop.optional().describe('Photo crop, top to bottom (0-100).'),
  included: z.boolean().optional(),
  includes: z.array(z.string().max(200)).max(24).optional(),
  hidden: z.boolean().optional(),
};

// Generic words ask for everything rather than name a dish or section.
const generic = new Set(['a', 'all', 'the', 'my', 'every', 'photo', 'photos', 'image', 'images', 'picture', 'pictures', 'dish', 'dishes', 'menu', 'item', 'items', 'site', 'website']);
const normalize = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
function matches(query: string, label: string) {
  const target = normalize(label);
  return normalize(query).split(' ').filter((word) => word && !generic.has(word)).every((word) => target.includes(word));
}

function imageSlots(data: SiteData) {
  const blocks: { id: string; type: string; props: EditableFields }[] = [
    { id: 'site', type: 'site', props: data.root.props },
    ...data.root.props.sections.flatMap((block) => [block, ...(block.props.entries ?? [])])
      .map((block) => ({ id: block.props.id, type: block.type, props: block.props })),
  ];
  return blocks.flatMap(({ id, type, props }) => {
    const definition = definitions[type];
    const section = definition.title;
    const images = Object.entries(definition.images).map(([key, field]) => ({
      id: [id, 'image', key].join(':'), section, section_id: id,
      name: field.label ?? key, src: props.images[key]?.src ?? field.src ?? '',
    }));
    const items = Object.entries(definition.items).flatMap(([key, list]) => {
      if (!list.fields.includes('image')) return [];
      return (props.lists[key] ?? list.rows).map((item: ContentItem) => ({
        id: [id, 'item', key, item.id].join(':'), section, section_id: id, name: item.name, src: item.image ?? '',
      }));
    });
    return [...images, ...items];
  });
}

function replaceSlot(data: SiteData, slotId: string, src: string, alt?: string, x?: number, y?: number) {
  const [id, kind, key, itemId] = slotId.split(':');
  const { type, props } = locate(data, id);
  const definition = definitions[type];
  if (kind === 'image' && definition.images[key]) {
    const image = { ...(props.images[key] ?? { src: definition.images[key].src, alt: definition.images[key].alt }), src };
    if (alt !== undefined) image.alt = alt;
    if (x !== undefined) image.x = x;
    if (y !== undefined) image.y = y;
    props.images[key] = image;
    return { image: definition.images[key].label, section: definition.title };
  }
  if (kind === 'item' && definition.items[key]?.fields.includes('image')) {
    props.lists[key] ??= structuredClone(definition.items[key].rows);
    const item = props.lists[key].find((row) => row.id === itemId);
    if (item) {
      Object.assign(item, { image: src }, alt !== undefined ? { alt } : {}, x !== undefined ? { x } : {}, y !== undefined ? { y } : {});
      return { image: item.name, section: definition.title };
    }
  }
  throw new HttpError(404, 'This image slot is no longer available. Find it again with find_image_slots.');
}

const json = (data: Record<string, unknown>) => ({ content: [{ type: 'text' as const, text: JSON.stringify(data) }] });

export function createDasariMcp(request: Request) {
  const server = new McpServer({ name: 'dasari-website-editor', version: '2.0.0' }, {
    instructions: 'Edits the Dasari Fusion Grill website. Start with get_site_overview, then get_section for exact keys, item IDs and colours. Every edit goes to a draft; the live site changes only when publish_draft runs, which you must do only when the owner explicitly asks to publish. Pass the revision returned by each call into the next edit.',
  });
  const origin = new URL(request.url).origin;

  async function run(action: () => Promise<Record<string, unknown>>) {
    if (!await authorizedMcp(request)) {
      return {
        isError: true,
        content: [{ type: 'text' as const, text: 'Connect your Dasari editor account to use this tool.' }],
        _meta: { 'mcp/www_authenticate': [mcpChallenge(request)] },
      };
    }
    try {
      return json(await action());
    } catch (error) {
      if (!(error instanceof HttpError)) console.error('Dasari MCP request failed:', error instanceof Error ? error.name : 'Unknown error');
      return { isError: true, ...json({ error: error instanceof HttpError ? error.message : 'Could not complete the edit. Try again.' }) };
    }
  }

  // Reading

  server.registerTool('get_site_overview', {
    title: 'Get the Dasari website overview',
    description: 'Every section of the website in page order, with IDs, visibility, photo and item counts, the colours each section shows, sections that can be added, and whether the draft has unpublished changes. Call this first.',
    inputSchema: {}, annotations: read, _meta: labels,
  }, () => run(async () => overview((await readSite()).state)));

  server.registerTool('get_section', {
    title: 'Get one website section in full',
    description: 'All editable content of one section: text keys and values, images with slot IDs, every list with item IDs and fields, colours (custom or theme default, as hex) and layout options.',
    inputSchema: { section_id: sectionId }, annotations: read, _meta: labels,
  }, ({ section_id }) => run(async () => {
    const { state } = await readSite();
    return { revision: state.revision, ...sectionDetail(state.draft, section_id) };
  }));

  server.registerTool('find_items', {
    title: 'Find dishes and other list items',
    description: 'Search or list dishes, sauces, drinks, flavors, navigation links and every other list item across the site. Leave query empty to list everything. Returns section IDs, list keys and item IDs for edits.',
    inputSchema: { query: z.string().max(200).default(''), section_id: z.string().max(160).optional(), offset },
    annotations: read, _meta: labels,
  }, ({ query, section_id, offset }) => run(async () => {
    const { state } = await readSite();
    const results = allItems(state.draft).filter((entry) => (!section_id || entry.section_id === section_id)
      && matches(query, entry.item.name + ' ' + entry.section + ' ' + entry.list_label));
    return { revision: state.revision, ...page(results, offset) };
  }));

  server.registerTool('find_image_slots', {
    title: 'Find images on the Dasari site',
    description: 'List or search every image slot. Leave query empty to list all of them, for example to count photos; the summary then covers the whole site. Returns slot IDs for replace_image_in_draft.',
    inputSchema: { query: z.string().max(200).default(''), section: z.string().max(120).optional(), offset },
    annotations: read, _meta: labels,
  }, ({ query, section, offset }) => run(async () => {
    const { state } = await readSite();
    const all = imageSlots(state.draft)
      .filter((slot) => matches(query, slot.name + ' ' + slot.section) && (!section || matches(section, slot.section + ' ' + slot.section_id)))
      .map(({ id, name, section, section_id, src }) => ({ id, name, section, section_id, photo: src || null }));
    const filled = all.filter((slot) => slot.photo);
    const bySection: Record<string, number> = {};
    for (const slot of filled) bySection[slot.section] = (bySection[slot.section] ?? 0) + 1;
    return {
      revision: state.revision,
      summary: { slots: all.length, slots_with_photo: filled.length, different_photos: new Set(filled.map((slot) => slot.photo)).size, photos_by_section: bySection },
      ...page(all, offset),
    };
  }));

  server.registerTool('get_draft_changes', {
    title: 'List unpublished draft changes',
    description: 'Everything in the draft that differs from the live website. Show this to the owner before publishing.',
    inputSchema: {}, annotations: read, _meta: labels,
  }, () => run(async () => {
    const { state } = await readSite();
    const changes = draftChanges(state.published, state.draft);
    return { revision: state.revision, ...draftStatus(state), change_count: changes.length, changes: changes.slice(0, 150), more: Math.max(0, changes.length - 150) };
  }));

  // Sections

  server.registerTool('update_section_in_draft', {
    title: 'Edit a website section in the draft',
    description: 'Change any text, image description or crop, colour, layout, visibility or menu category name of one section (or "site" for header, footer, contact details and site-wide colours). Use get_section for the exact keys. Several changes can go in one call.',
    inputSchema: {
      section_id: sectionId, revision,
      visible: z.boolean().optional().describe('Show or hide the whole section.'),
      menu_category_name: z.string().max(120).optional(),
      menu_category_description: z.string().max(2000).optional(),
      text: z.record(z.string(), z.string().max(2400)).optional().describe('Text key → new value. Includes headings, paragraphs, buttons, links, address, phone and map links.'),
      images: z.record(z.string(), z.object({
        photo: z.string().max(2200).optional().describe('Reuse a site photo path, or "" to remove. New photos: replace_image_in_draft.'),
        alt: z.string().max(320).optional(), crop_x: crop.optional(), crop_y: crop.optional(),
      }).strict()).optional().describe('Image key → changes.'),
      colours: z.record(z.string(), z.string().max(20)).optional().describe('Colour key → hex such as #c85a28, or "default" to restore the theme colour.'),
      layout: z.object({
        image_placement: z.string().optional(), text_alignment: z.string().optional(), extras_order: z.string().optional(),
      }).strict().optional(),
    },
    annotations: draftEdit, _meta: labels,
  }, ({ section_id, revision, ...edit }) => run(() => changeDraft(revision, (draft) => editSection(draft, section_id, edit))));

  server.registerTool('add_section_in_draft', {
    title: 'Add a section to the draft',
    description: 'Add a page section or menu category, using a type from get_site_overview → sections_you_can_add. "photo-section" adds a photo-and-text block; "custom-category" adds a new menu category. Then fill it with update_section_in_draft and add_item_in_draft.',
    inputSchema: {
      type: z.string().max(80), revision, after_section_id: after,
      menu_category_name: z.string().max(120).optional().describe('Name for a new menu category.'),
    },
    annotations: draftEdit, _meta: labels,
  }, ({ type, revision, after_section_id, menu_category_name }) => run(() => changeDraft(revision,
    (draft) => addSection(draft, type, after_section_id, menu_category_name))));

  server.registerTool('move_section_in_draft', {
    title: 'Move a section in the draft',
    description: 'Reorder page sections, or menu categories within the menu.',
    inputSchema: { section_id: sectionId, after_section_id: z.string().max(160).describe('Place it after this section ID, or "start".'), revision },
    annotations: draftEdit, _meta: labels,
  }, ({ section_id, after_section_id, revision }) => run(() => changeDraft(revision, (draft) => moveSection(draft, section_id, after_section_id))));

  server.registerTool('remove_section_from_draft', {
    title: 'Remove a section from the draft',
    description: 'Delete a section and its content from the draft. To keep its content, hide it with update_section_in_draft instead. Confirm with the owner first.',
    inputSchema: { section_id: sectionId, revision },
    annotations: draftRemoval, _meta: labels,
  }, ({ section_id, revision }) => run(() => changeDraft(revision, (draft) => removeSection(draft, section_id))));

  // List items

  server.registerTool('add_item_in_draft', {
    title: 'Add a dish or list item to the draft',
    description: 'Add a dish, sauce, drink, flavor, navigation link or other list item. Use get_section for the list keys and the fields each list accepts. Add a photo afterwards with replace_image_in_draft.',
    inputSchema: { section_id: sectionId, list: listKey, after_item_id: after, revision, ...itemFields },
    annotations: draftEdit, _meta: labels,
  }, ({ section_id, list, after_item_id, revision, ...fields }) => run(() => changeDraft(revision,
    (draft) => addItem(draft, section_id, list, fields, after_item_id))));

  server.registerTool('update_item_in_draft', {
    title: 'Edit a dish or list item in the draft',
    description: 'Change any field of one list item: name, price, description, calories, badge, link, visibility and more. Use find_items or get_section for its IDs.',
    inputSchema: { section_id: sectionId, item_id: z.string().max(160), list: listKey, revision, ...itemFields },
    annotations: draftEdit, _meta: labels,
  }, ({ section_id, item_id, list, revision, ...changes }) => run(() => changeDraft(revision,
    (draft) => updateItem(draft, section_id, list, item_id, changes))));

  server.registerTool('move_item_in_draft', {
    title: 'Reorder a list item in the draft',
    description: 'Move a dish or other list item within its list.',
    inputSchema: { section_id: sectionId, item_id: z.string().max(160), after_item_id: z.string().max(160).describe('Place it after this item ID, or "start".'), list: listKey, revision },
    annotations: draftEdit, _meta: labels,
  }, ({ section_id, item_id, after_item_id, list, revision }) => run(() => changeDraft(revision,
    (draft) => moveItem(draft, section_id, list, item_id, after_item_id))));

  server.registerTool('remove_item_from_draft', {
    title: 'Delete a dish or list item from the draft',
    description: 'Delete one list item. To keep it for later, set hidden with update_item_in_draft instead. Confirm with the owner first.',
    inputSchema: { section_id: sectionId, item_id: z.string().max(160), list: listKey, revision },
    annotations: draftRemoval, _meta: labels,
  }, ({ section_id, item_id, list, revision }) => run(() => changeDraft(revision,
    (draft) => removeItem(draft, section_id, list, item_id))));

  // Photos

  server.registerTool('replace_image_in_draft', {
    title: 'Replace an image in the Dasari draft',
    description: 'Put a new photo into one image slot (slot IDs come from find_image_slots or get_section). Give exactly one source: image (a file attached in ChatGPT), image_url (a public https link to the image file, or a photo path already on the site), or image_base64. The photo is optimised and saved to the draft.',
    inputSchema: {
      slot_id: z.string().min(1).max(500), revision,
      image: file.optional(),
      image_url: z.string().max(4000).optional(),
      image_base64: z.string().max(22_000_000).optional(),
      alt_text: z.string().max(320).optional(), crop_x: crop.optional(), crop_y: crop.optional(),
    },
    annotations: draftEdit,
    _meta: { ...labels, 'openai/fileParams': ['image'] },
  }, ({ slot_id, revision, image, image_url, image_base64, alt_text, crop_x, crop_y }) => run(async () => {
    const sources = [image, image_url, image_base64].filter((source) => source !== undefined).length;
    if (sources !== 1) throw new HttpError(400, 'Give exactly one photo source: image, image_url or image_base64.');
    const { state } = await readSite();
    if (revision && revision !== state.revision) throw new WriteConflict();
    replaceSlot(structuredClone(state.draft), slot_id, '');
    const url = image_url?.startsWith('/') ? image_url
      : await saveImage(image ? await fetchChatImage(image.download_url) : image_url ? await fetchPublicImage(image_url) : decodeImage(image_base64 ?? ''));
    const result = await changeDraft(state.revision, (draft) => replaceSlot(draft, slot_id, url, alt_text, crop_x, crop_y));
    return { ...result, preview_image: new URL(url, origin).href, editor: new URL('/admin', origin).href };
  }));

  // Publishing

  server.registerTool('publish_draft', {
    title: 'Publish the draft to the live website',
    description: 'Make the draft live for every visitor. Only call this when the owner has explicitly asked to publish in this conversation; show them get_draft_changes first.',
    inputSchema: { revision, confirm: z.literal(true).describe('Must be true: the owner asked to publish.') },
    annotations: { readOnlyHint: false, destructiveHint: true, openWorldHint: true, idempotentHint: true },
    _meta: labels,
  }, ({ revision }) => run(async () => {
    const { state } = await readSite();
    if (revision && revision !== state.revision) throw new WriteConflict();
    const changes = draftChanges(state.published, state.draft);
    if (!changes.length) return { status: 'nothing_to_publish', revision: state.revision };
    const saved = await saveSite(state.draft, state.revision, true);
    return { status: 'published', published_changes: changes.length, revision: saved.revision, site: new URL('/', origin).href };
  }));

  server.registerTool('discard_draft_changes', {
    title: 'Discard all unpublished draft changes',
    description: 'Reset the draft to match the live website, throwing away every unpublished edit. Only call when the owner asks; show them get_draft_changes first.',
    inputSchema: { revision, confirm: z.literal(true).describe('Must be true: the owner asked to discard.') },
    annotations: draftRemoval, _meta: labels,
  }, ({ revision }) => run(async () => {
    const { state } = await readSite();
    if (revision && revision !== state.revision) throw new WriteConflict();
    const saved = await saveSite(state.published, state.revision, false);
    return { status: 'draft_reset_to_live_site', revision: saved.revision };
  }));

  return server;
}
