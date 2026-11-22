// Daily board Worker entry. Route modules import { route, json } from './router.js' and register on import;
// add their side-effect imports below (before use), never import from this file.
import { handle } from './router.js';
import './accounts.js';
import './runs.js';
import './board.js';
import './admin.js';
import './career.js';
import './replays.js';
import './labs.js';
import './counts.js';
import { dispatch } from './cron.js';

export { handle };
export default {
  fetch: (request, env) => handle(request, env),
  // The release clock (cron.js): starts the promote, verify and watch workflows on GitHub.
  scheduled: (event, env, ctx) => ctx.waitUntil(dispatch(event.cron, env).then((r) => console.log(event.cron, JSON.stringify(r)))),
};
