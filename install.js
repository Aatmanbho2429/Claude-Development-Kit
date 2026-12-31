#!/usr/bin/env node
// Copies the kit into a project. Never overwrites a file the project has changed. Needs only Node.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const source = path.join(__dirname, 'kit');
const version = require('./package.json').version;
const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const target = path.resolve(args.find(a => !a.startsWith('--')) || '.');

function stop(message) {
  console.error(message);
  process.exit(1);
}

if (args.includes('--help')) stop('Usage: node install.js [project folder] [--dry-run]');
if (!fs.existsSync(target) || !fs.statSync(target).isDirectory()) stop(`Folder not found: ${target}`);
if (target === __dirname || target.startsWith(source)) stop('This is the kit itself. Give the folder of the project to set up.');

const manifestPath = path.join(target, '.claude', 'kit-manifest.json');
const manifest = fs.existsSync(manifestPath) ? JSON.parse(fs.readFileSync(manifestPath, 'utf8')) : { files: {} };
// Line endings are ignored, so a Windows checkout doesn't look like a change
const hash = file => crypto.createHash('sha256').update(fs.readFileSync(file, 'latin1').replace(/\r/g, ''), 'latin1').digest('hex');
const write = (file, content) => {
  if (dryRun) return;
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
};

const report = { added: [], updated: [], kept: [], removed: [], retired: [] };
const installed = {};
const special = new Set(['CLAUDE.md', '.claude/settings.json']);
const kitFiles = fs.readdirSync(source, { recursive: true, withFileTypes: true })
  .filter(entry => entry.isFile())
  .map(entry => path.relative(source, path.join(entry.parentPath || entry.path, entry.name)).split(path.sep).join('/'))
  .filter(name => !special.has(name))
  .sort();

for (const name of kitFiles) {
  const from = path.join(source, name);
  const to = path.join(target, name);
  const next = hash(from);
  if (!fs.existsSync(to)) report.added.push(name);
  else {
    const current = hash(to);
    if (current !== next && current !== manifest.files[name]) {
      report.kept.push(name);
      if (manifest.files[name]) installed[name] = manifest.files[name];
      continue;
    }
    if (current !== next) report.updated.push(name);
  }
  installed[name] = next;
  if (!fs.existsSync(to) || hash(to) !== next) write(to, fs.readFileSync(from));
}
Object.keys(manifest.files).filter(name => !kitFiles.includes(name) && fs.existsSync(path.join(target, name)))
  .forEach(name => {
    // Only a file this installer wrote and nobody changed is removed
    const file = path.join(target, name);
    if (path.resolve(file).startsWith(target + path.sep) && hash(file) === manifest.files[name]) {
      if (!dryRun) fs.unlinkSync(file);
      report.removed.push(name);
    } else report.retired.push(name);
  });

const guide = path.join(target, 'CLAUDE.md');
const hasGuide = [guide, path.join(target, '.claude', 'CLAUDE.md')].some(file => fs.existsSync(file));
if (!hasGuide) {
  write(guide, fs.readFileSync(path.join(source, 'CLAUDE.md')));
  report.added.push('CLAUDE.md');
}

// Settings are merged: the project's own values win, missing safety rules are added
const settingsPath = path.join(target, '.claude', 'settings.json');
const kitSettings = JSON.parse(fs.readFileSync(path.join(source, '.claude', 'settings.json'), 'utf8'));
let settingsNote = '';
if (!fs.existsSync(settingsPath)) {
  write(settingsPath, `${JSON.stringify(kitSettings, null, 2)}\n`);
  report.added.push('.claude/settings.json');
} else {
  try {
    const before = fs.readFileSync(settingsPath, 'utf8').replace(/^\uFEFF/, '');
    const own = JSON.parse(before);
    const { permissions, ...values } = kitSettings;
    const merged = { ...values, ...own, permissions: { ...own.permissions } };
    for (const kind of ['ask', 'deny']) {
      merged.permissions[kind] = [...new Set([...(own.permissions?.[kind] || []), ...permissions[kind]])];
    }
    if (JSON.stringify(merged) !== JSON.stringify(own)) {
      write(settingsPath, `${JSON.stringify(merged, null, 2)}\n`);
      report.updated.push('.claude/settings.json (added what was missing)');
    }
  } catch {
    settingsNote = '.claude/settings.json is not valid JSON, so it was left alone. Fix it and run this again.';
  }
}

const ignorePath = path.join(target, '.gitignore');
const ignore = fs.existsSync(ignorePath) ? fs.readFileSync(ignorePath, 'utf8') : '';
const ignored = ignore.split(/\r?\n/).map(line => line.trim());
const missing = ['.claude/settings.local.json', 'CLAUDE.local.md'].filter(line => !ignored.includes(line));
if (missing.length) {
  write(ignorePath, `${ignore}${ignore && !ignore.endsWith('\n') ? '\n' : ''}${missing.join('\n')}\n`);
  report.updated.push('.gitignore (local Claude files)');
}

write(manifestPath, `${JSON.stringify({ kitVersion: version, files: installed }, null, 2)}\n`);

const list = (title, names) => names.length && console.log(`\n${title} (${names.length})\n${names.map(n => `  ${n}`).join('\n')}`);
console.log(`${dryRun ? 'Dry run, nothing written. ' : ''}Project dev kit ${version} -> ${target}`);
list('Added', report.added);
list('Updated', report.updated);
list('Kept yours, because it was changed or already there', report.kept);
list('Removed, because the kit replaced them and you hadn\'t changed them', report.removed);
list('No longer in the kit, but you changed them; delete if you don\'t need them', report.retired);
if (settingsNote) console.log(`\n${settingsNote}`);
if (hasGuide) console.log('\nYour CLAUDE.md was not changed. /setup-project will check it with you.');
if (ignored.some(line => /^\/?\.claude\/?\*{0,2}$/.test(line))) console.log('\nNote: .gitignore excludes .claude, so teammates won\'t get this setup from git.');
console.log('\nNext: open Claude Code in that folder and run /setup-project');
