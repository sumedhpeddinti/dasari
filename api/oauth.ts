import { nodeHandler } from '../server/http.js';
import { handleOAuth } from '../server/oauth.js';

export default nodeHandler(handleOAuth);
