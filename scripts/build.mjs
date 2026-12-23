import { build } from 'esbuild';
await build({ entryPoints: ['src/site.js', 'src/admin.js'], bundle: true, splitting: true, format: 'esm', minify: true, target: 'es2022', outdir: 'public/js', chunkNames: 'chunk-[hash]', logLevel: 'info' });
