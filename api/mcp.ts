import { WebStandardStreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js';
import { json, nodeHandler } from '../server/http.js';
import { createDasariMcp } from '../server/mcp-tools.js';
import { authorizedMcp, mcpChallenge } from '../server/oauth.js';

export async function handleMcp(request: Request) {
  // Clients such as Claude and Gemini only start sign-in when the connection itself returns 401.
  if (!await authorizedMcp(request)) {
    return json({ error: 'Sign in to use the Dasari editor.' }, 401, { 'WWW-Authenticate': mcpChallenge(request) });
  }
  if (request.method !== 'POST') return new Response(null, { status: 405, headers: { Allow: 'POST' } });
  const server = createDasariMcp(request);
  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined, enableJsonResponse: true,
  });
  await server.connect(transport);
  return transport.handleRequest(request);
}

export default nodeHandler(handleMcp);
