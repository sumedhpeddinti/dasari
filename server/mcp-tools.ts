import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { definitions, walkBlocks, type ContentItem, type EditableFields, type SiteData } from '../src/content/model.js';
import { fetchChatImage, saveImage } from './images.js';
import { authorizedMcp, mcpChallenge, mcpScope } from './oauth.js';
import { HttpError, readSite, saveSite, WriteConflict } from './storage.js';

const authenticated = [{ type: 'oauth2', scopes: [mcpScope] }];
const labels = { securitySchemes: authenticated };
const file = z.object({
  download_url: z.string().url(),
  file_id: z.string().min(1),
  mime_type: z.string().optional(),
  file_name: z.string().optional(),
}).strict();

function itemImage(item: ContentItem) {
  return item.image || '';
}

function imageSlots(data: SiteData) {
  const blocks: { type: string; props: EditableFields & { id: string } }[] = [
    { type: 'site', props: { ...data.root.props, id: 'site' } }, ...walkBlocks(data),
  ];
  return blocks.flatMap(({ type, props }) => {
    const section = definitions[type].title;
    const images = Object.entries(props.images).map(([key, image]) => ({
      id: [props.id, 'image', key].join(':'), section,
      name: definitions[type].images[key]?.label ?? image.alt ?? key,
      src: image.src || '', replace: (src: string, alt?: string) => {
        props.images[key] = { ...image, src, ...(alt !== undefined ? { alt } : {}) };
      },
    }));
    const itemImages = Object.entries(props.lists).flatMap(([key, list]) => {
      if (!definitions[type].items[key]?.fields.includes('image')) return [];
      return list.map((item) => ({
        id: [props.id, 'item', key, item.id].join(':'), section,
        name: item.name, src: itemImage(item),
        replace: (src: string, alt?: string) => {
          item.image = src;
          if (alt !== undefined) item.alt = alt;
        },
      }));
    });
    return [...images, ...itemImages];
  });
}

const normalize = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

// Words that ask for everything rather than name a dish or section.
const generic = new Set(['a', 'all', 'the', 'my', 'every', 'photo', 'photos', 'image', 'images', 'picture', 'pictures', 'dish', 'dishes', 'menu', 'item', 'items', 'site', 'website']);

function matches(query: string, label: string) {
  const words = normalize(query).split(' ').filter((word) => word && !generic.has(word));
  const target = normalize(label);
  return words.every((word) => target.includes(word));
}

const pageSize = 100;
const page = <T>(items: T[], offset: number) => ({
  matches: items.slice(offset, offset + pageSize),
  total: items.length,
  next_offset: offset + pageSize < items.length ? offset + pageSize : null,
});
const offset = z.number().int().min(0).default(0);

function response(data: Record<string, unknown>) {
  return { content: [{ type: 'text' as const, text: JSON.stringify(data) }] };
}

export function createDasariMcp(request: Request) {
  const server = new McpServer({ name: 'dasari-website-editor', version: '1.0.0' });
  async function run(action: () => Promise<Record<string, unknown>>) {
    if (!await authorizedMcp(request)) {
      return {
        isError: true,
        content: [{ type: 'text' as const, text: 'Connect your Dasari editor account to use this tool.' }],
        _meta: { 'mcp/www_authenticate': [mcpChallenge(request)] },
      };
    }
    try {
      return response(await action());
    } catch (error) {
      if (!(error instanceof HttpError)) console.error('Dasari MCP request failed:', error instanceof Error ? error.name : 'Unknown error');
      return { isError: true, ...response({ error: error instanceof HttpError ? error.message : 'Could not complete the draft edit. Try again.' }) };
    }
  }

  server.registerTool('find_image_slots', {
    title: 'Find images on the Dasari site',
    description: 'List or search the image slots on the site. Leave query empty to list every slot, for example to count photos; the summary then covers the whole site. Or search by dish name, section, or image description. Returns exact slot IDs, current photos and the draft revision for a replacement. Follow next_offset for more results. If multiple slots match a replacement, let the user choose the section.',
    inputSchema: { query: z.string().max(200).default(''), section: z.string().max(120).optional(), offset },
    annotations: { readOnlyHint: true, openWorldHint: false },
    _meta: labels,
  }, ({ query, section, offset }) => run(async () => {
    const { state } = await readSite();
    const all = imageSlots(state.draft)
      .filter((slot) => matches(query, slot.name + ' ' + slot.section) && (!section || matches(section, slot.section)))
      .map(({ id, name, section, src }) => ({ id, name, section, photo: src || null }));
    const filled = all.filter((slot) => slot.photo);
    const bySection: Record<string, number> = {};
    for (const slot of filled) bySection[slot.section] = (bySection[slot.section] ?? 0) + 1;
    const summary = {
      slots: all.length, slots_with_photo: filled.length,
      different_photos: new Set(filled.map((slot) => slot.photo)).size, photos_by_section: bySection,
    };
    return { revision: state.revision, summary, ...page(all, offset) };
  }));

  server.registerTool('replace_image_in_draft', {
    title: 'Replace an image in the Dasari draft',
    description: 'Replace exactly one image using a file attached in ChatGPT. Use find_image_slots first to obtain the exact slot ID and revision. When the user provided a screenshot to identify the old image, pass only their chosen replacement image here. This updates the draft for review in /admin.',
    inputSchema: {
      slot_id: z.string().min(1).max(500),
      revision: z.string().min(1),
      image: file,
      alt_text: z.string().max(320).optional(),
    },
    annotations: { readOnlyHint: false, destructiveHint: true, openWorldHint: false, idempotentHint: false },
    _meta: { ...labels, 'openai/fileParams': ['image'] },
  }, ({ slot_id, revision, image, alt_text }) => run(async () => {
    const { state } = await readSite();
    if (revision !== state.revision) throw new WriteConflict();
    const slot = imageSlots(state.draft).find((candidate) => candidate.id === slot_id);
    if (!slot) throw new HttpError(404, 'This image slot is no longer available. Find it again.');
    const url = await saveImage(await fetchChatImage(image.download_url));
    slot.replace(url, alt_text);
    await saveSite(state.draft, revision, false);
    const origin = new URL(request.url).origin;
    return {
      status: 'draft_saved', image: slot.name, section: slot.section,
      preview_image: new URL(url, origin).href, editor: new URL('/admin', origin).href,
      message: 'The replacement is ready in the draft. Open the editor to review and publish.',
    };
  }));

  server.registerTool('find_dishes', {
    title: 'Find dishes on the Dasari menu',
    description: 'List or search menu dishes with their current prices, descriptions and visibility. Leave query empty to list every dish. Follow next_offset for more results. Use the returned section and item IDs for edits.',
    inputSchema: { query: z.string().max(200).default(''), offset },
    annotations: { readOnlyHint: true, openWorldHint: false },
    _meta: labels,
  }, ({ query, offset }) => run(async () => {
    const { state } = await readSite();
    const results = walkBlocks(state.draft).flatMap(({ type, props }) => (props.lists.dishes ?? [])
      .filter((item) => matches(query, item.name + ' ' + definitions[type].title))
      .map((item) => ({ ...item, section: definitions[type].title, section_id: props.id })));
    return { revision: state.revision, ...page(results, offset) };
  }));

  server.registerTool('update_dish_in_draft', {
    title: 'Edit a Dasari dish in the draft',
    description: 'Change one existing dish name, price, description or visibility. Use find_dishes first. The owner reviews and publishes in /admin.',
    inputSchema: {
      section_id: z.string(),
      item_id: z.string(),
      revision: z.string(),
      name: z.string().min(1).max(240).optional(),
      price: z.string().max(120).optional(),
      description: z.string().max(2000).optional(),
      hidden: z.boolean().optional(),
    },
    annotations: { readOnlyHint: false, destructiveHint: true, openWorldHint: false, idempotentHint: false },
    _meta: labels,
  }, ({ section_id, item_id, revision, ...edit }) => run(async () => {
    const { state } = await readSite();
    if (revision !== state.revision) throw new WriteConflict();
    const section = walkBlocks(state.draft).find(({ props }) => props.id === section_id);
    const dish = section?.props.lists.dishes?.find(({ id }) => id === item_id);
    if (!dish) throw new HttpError(404, 'This dish is no longer available. Find the current dish again.');
    if (!Object.keys(edit).length) throw new HttpError(400, 'Choose a dish field to change.');
    Object.assign(dish, edit);
    await saveSite(state.draft, revision, false);
    return { status: 'draft_saved', dish, editor: new URL('/admin', request.url).href };
  }));
  return server;
}
