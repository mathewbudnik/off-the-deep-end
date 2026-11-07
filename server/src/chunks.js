// Run chunks are stored gzip-compressed (run_chunks.data); runs.js compresses on write, admin.js decompresses on read.
// CompressionStream is a Workers and Node 24 global.
const pipe = async (bytes, stream) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());

export const gzip = (bytes) => pipe(bytes, new CompressionStream('gzip'));
export const gunzip = (data) => pipe(new Uint8Array(data), new DecompressionStream('gzip'));
