// Daily board Worker entry. Route modules import { route, json } from './router.js' and register on import;
// add their side-effect imports below (before use), never import from this file.
import { handle } from './router.js';
import './accounts.js';
import './runs.js';
import './board.js';
import './admin.js';
import './career.js';

export { handle };
export default { fetch: (request, env) => handle(request, env) };
