// Test-only route module: proves the pattern later tasks use (import route from router.js, register on import).
import { route } from '../../server/src/router.js';
route('GET', '/fixture/:id', ({ params }) => ({ id: params.id }));
