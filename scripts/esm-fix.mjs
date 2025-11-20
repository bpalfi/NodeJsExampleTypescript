// Post-build script to fix ESM relative imports/exports in dist
// - Appends .js for file imports when needed
// - Rewrites directory imports to /index.js when the target is a folder
import fs from 'node:fs';
import path from 'node:path';

const distDir = path.resolve(process.cwd(), 'dist');

/**
 * Returns true if the specifier already has an extension or is not a relative path.
 */
function shouldSkip(spec) {
  if (!spec.startsWith('./') && !spec.startsWith('../')) return true;
  // ignore URLs (rare in compiled code) and absolute paths
  if (spec.startsWith('node:') || spec.startsWith('http:') || spec.startsWith('https:')) return true;
  // has extension already
  if (/\.(js|cjs|mjs|json|node)$/.test(spec)) return true;
  // ends with slash (directory import trailing slash) — let resolver handle below by not skipping
  return false;
}

/**
 * Resolve a relative specifier from a given file to an actual path inside dist.
 * Preference order:
 * 1) <spec>.js exists → use that
 * 2) <spec>/index.js exists → use that
 * 3) Fallback to appending .js (original behavior)
 */
function resolveSpecifier(filePath, spec) {
  const fileDir = path.dirname(filePath);
  // Normalize removing any trailing slash for checks
  const cleanSpec = spec.endsWith('/') ? spec.slice(0, -1) : spec;
  const asFile = path.resolve(fileDir, cleanSpec + '.js');
  const asIndex = path.resolve(fileDir, cleanSpec, 'index.js');
  if (fs.existsSync(asFile)) return cleanSpec + '.js';
  if (fs.existsSync(asIndex)) return cleanSpec + '/index.js';
  return cleanSpec + '.js';
}

function fixFile(filePath) {
  const src = fs.readFileSync(filePath, 'utf8');
  let changed = false;

  // Replace: import ... from '...'
  const fromRe = /(from\s+['"])([^'"\n]+)(['"])/g;
  // Replace: import '...'
  const importOnlyRe = /(import\s*\(\s*['"]([^'"\n]+)['"]\s*\)|import\s+['"]([^'"\n]+)['"])/g;
  // Replace: export ... from '...'
  const exportFromRe = /(export\s+[^;]*?from\s+['"])([^'"\n]+)(['"])/g;

  let out = src
    .replace(fromRe, (m, p1, spec, p3) => {
      if (shouldSkip(spec)) return m;
      const fixed = resolveSpecifier(filePath, spec);
      if (fixed === spec) return m;
      changed = true;
      return `${p1}${fixed}${p3}`;
    })
    .replace(exportFromRe, (m, p1, spec, p3) => {
      if (shouldSkip(spec)) return m;
      const fixed = resolveSpecifier(filePath, spec);
      if (fixed === spec) return m;
      changed = true;
      return `${p1}${fixed}${p3}`;
    })
    .replace(importOnlyRe, (m) => {
      // Handle both dynamic and bare import forms
      // Extract the quoted string
      const match = m.match(/['"]([^'"\n]+)['"]/);
      if (!match) return m;
      const spec = match[1];
      if (shouldSkip(spec)) return m;
      const fixed = resolveSpecifier(filePath, spec);
      if (fixed === spec) return m;
      changed = true;
      return m.replace(spec, fixed);
    });

  if (changed) {
    fs.writeFileSync(filePath, out, 'utf8');
  }
}

function walk(dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const e of entries) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) {
      walk(p);
    } else if (e.isFile() && p.endsWith('.js')) {
      fixFile(p);
    }
  }
}

if (fs.existsSync(distDir)) {
  walk(distDir);
  console.log('[esm-fix] Applied .js extension to relative imports/exports in dist (with index.js resolution)');
} else {
  console.warn('[esm-fix] dist directory not found, skipping');
}
