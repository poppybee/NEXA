// Builds www/ for Capacitor from app/index.html (the same page as the claude.ai artifact)
// plus the native bridge (src/native.js), bundled with esbuild.
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';

rmSync('www', { recursive: true, force: true });
mkdirSync('www', { recursive: true });
await build({ entryPoints: ['src/native.js'], bundle: true, format: 'iife', target: ['safari15', 'chrome100'], minify: true, outfile: 'www/native.js' });

let html = readFileSync('app/index.html', 'utf8');
const tag = '<script src="native.js"></script>\n';
const at = html.indexOf('<script>');
if (at < 0) throw new Error('app/index.html: main <script> not found');
html = html.slice(0, at) + tag + html.slice(at);
writeFileSync('www/index.html', html);
console.log('www/ built');
