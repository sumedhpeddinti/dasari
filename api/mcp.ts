import { WebStandardStreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js';
import { nodeHandler } from '../server/http.js';
import { createDasariMcp } from '../server/mcp-tools.js';

export async function handleMcp(request: Request) {
  if (request.method !== 'POST') return new Response(null, { status: 405, headers: { Allow: 'POST' } });
  const server = createDasariMcp(request);
  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined, enableJsonResponse: true,
  });
  await server.connect(transport);
  return transport.handleRequest(request);
}

export default nodeHandler(handleMcp);
