import { nodeHandler } from '../server/http';
import { handleOAuth } from '../server/oauth';

export default nodeHandler(handleOAuth);
