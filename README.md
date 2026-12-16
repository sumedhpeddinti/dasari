# Dasari website editor

The existing React site and the Puck editor run in one Vercel project. Open `/admin` to edit the landing page. The left sidebar shows available blocks and the page outline. Select a block to edit dishes, links, images, copy, or colors. Use the viewport controls to review desktop and mobile before publishing.

- **Save draft** stores work for later. **Publish** updates the public site from the current draft.
- **Items & links** lets you add, remove, and reorder menu entries and carousel slides. Existing promotions may have prices printed inside the artwork. Replace those images when the advertised prices change.
- **Images** lets you upload, replace, remove, and crop photos. **Style** lets you change colors, move supported image and text columns, and adjust alignment. Use **Photo & text** to add a new section and **New category** to add a menu category.
- The menus on this site are edited in Dasari. Orders placed through the separate Slice service use the menu maintained in Slice.

## Local development

Run `npm ci` and `npm run dev`, then open `http://localhost:5173/admin`. On localhost the default password is `dasari-local-editor`. Local content and images are stored in the ignored `.dasari/` directory. Set `DASARI_DATA_DIR` to use a separate local workspace.

## Vercel

Connect a **private Vercel Blob store** to the existing project. Vercel can provide `BLOB_STORE_ID` and OIDC automatically. A private `BLOB_READ_WRITE_TOKEN` also works. Add `ADMIN_PASSWORD` (at least 16 characters) and `ADMIN_SESSION_SECRET` (at least 32 characters) as server-side secrets. Give preview environments separate credentials from production. Set `SITE_ORIGIN` to the canonical HTTPS origin for production OAuth when using a custom domain.

Preview branch drafts and uploads use separate storage paths from production. Publishing in a preview updates that preview. Publishing at the production domain updates the live site.

## Connecting AI apps

Add `https://your-dasari-domain/api/mcp` as a custom MCP connector and sign in with the editor password when asked. Leave the OAuth client ID and secret empty: apps register themselves.

- **Claude:** Settings → Connectors → Add custom connector.
- **ChatGPT:** add a custom MCP plugin with OAuth, in a workspace that supports custom MCP write tools.
- **Gemini:** Settings → Connectors → add a custom app.

`server/oauth-clients.ts` lists the accepted callback addresses (ChatGPT, Claude, Gemini, VS Code, Cursor and apps on your own computer). Add any other exact callback URI to `MCP_OAUTH_REDIRECT_URIS` and redeploy. Set `SITE_ORIGIN_ALIASES` to other addresses of the site, comma-separated, that should also work as MCP URLs.

The MCP tools cover everything the editor does: every section's text, links and contact details, colours (reported as hex, custom or theme default), layout, visibility, adding, moving and removing sections, menu categories and list items (dishes, sauces, drinks, flavors, navigation links), photos, the list of unpublished changes, discarding them and publishing. Edits save to the draft; `publish_draft` makes them live and is meant to run only when the owner asks. The editing rules are shared with `/admin` through `src/content/editable-options.ts`.

New photos can come from a ChatGPT attachment, a public https link to the image file, or base64 data. Links to private network addresses are refused.

The **MCP** button in `/admin` copies the configured server URL. Clients that support bearer API keys can also use **Copy key** and send it in the `Authorization: Bearer <key>` header. For each deployment that needs key access, set a sensitive `MCP_API_KEY` environment variable with the prefix `dasari_mcp_` followed by 32 random bytes encoded as unpadded Base64URL. Replace that variable and redeploy to rotate the key.

Attach a photo in a chat using the plugin and ask for a named image replacement. For example, “Replace the Butter Chicken photo in Indian Curry Bowls with this attached image.” The tool finds the exact image slot and saves the replacement to the current draft. Open `/admin` to review the result and publish. In an already open editor, reload to see changes made through ChatGPT.
