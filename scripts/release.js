#!/usr/bin/env node
// Copyright (c) 2025 Yana (https://yanavix.com/). Licensed under the MIT License. See LICENSE.
//
// Release helper. Keeps manifest.json and version.json in lockstep, then
// commits, tags and pushes a release. Refuses to run on a dirty tree or the
// wrong branch so a published version is always reproducible.

'use strict';

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const readline = require('readline');

const ROOT = path.resolve(__dirname, '..');
const MANIFEST = path.join(ROOT, 'manifest.json');
const VERSION_FILE = path.join(ROOT, 'version.json');
const RELEASES_URL = 'https://github.com/hi-yana/tassio/releases/new';

const rawArgs = process.argv.slice(2);
const flags = new Set(rawArgs.filter(a => a.startsWith('--')));
const target = rawArgs.find(a => !a.startsWith('-'));
const dryRun = flags.has('--dry-run');
const assumeYes = flags.has('--yes') || rawArgs.includes('-y');

function fail(message) {
  console.error('\nERROR: ' + message);
  process.exit(1);
}

function note(message) {
  console.log('  ' + message);
}

function gitResult(gitArgs) {
  try {
    return execFileSync('git', gitArgs, {
      cwd: ROOT,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore']
    }).trim();
  } catch {
    return null;
  }
}

function git(gitArgs, inherit = false) {
  try {
    return execFileSync('git', gitArgs, {
      cwd: ROOT,
      encoding: 'utf8',
      stdio: inherit ? 'inherit' : 'pipe'
    });
  } catch (err) {
    fail('git ' + gitArgs.join(' ') + ' failed' + (err.stderr ? ':\n' + String(err.stderr).trim() : ''));
  }
}

function parseVersion(value) {
  return String(value).split('.').map(n => parseInt(n, 10));
}

function isValidVersion(value) {
  if (!/^\d+(\.\d+){0,3}$/.test(value)) return false;
  return value.split('.').every(part => {
    if (part.length > 1 && part[0] === '0') return false;
    const n = Number(part);
    return n >= 0 && n <= 65535;
  });
}

function compareVersions(a, b) {
  const pa = parseVersion(a);
  const pb = parseVersion(b);
  const len = Math.max(pa.length, pb.length);
  for (let i = 0; i < len; i++) {
    const x = pa[i] || 0;
    const y = pb[i] || 0;
    if (x !== y) return x > y ? 1 : -1;
  }
  return 0;
}

function confirm(question) {
  return new Promise(resolve => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    rl.question(question, answer => {
      rl.close();
      resolve(/^y(es)?$/i.test(answer.trim()));
    });
  });
}

async function main() {
  if (!target) {
    fail('Usage: node scripts/release.js <version> [--dry-run] [--yes]\nExample: node scripts/release.js 1.1');
  }
  if (!isValidVersion(target)) {
    fail(`Invalid version "${target}". Use 1-4 dot-separated numbers (each 0-65535, no leading zeros), e.g. 1.1 or 1.2.0.`);
  }
  if (!fs.existsSync(MANIFEST)) fail('manifest.json not found. Run this from inside the repo.');
  if (!fs.existsSync(VERSION_FILE)) fail('version.json not found. Create it before releasing.');

  let manifest;
  let versionFile;
  try {
    manifest = JSON.parse(fs.readFileSync(MANIFEST, 'utf8'));
  } catch (err) {
    fail('manifest.json is not valid JSON: ' + err.message);
  }
  try {
    versionFile = JSON.parse(fs.readFileSync(VERSION_FILE, 'utf8'));
  } catch (err) {
    fail('version.json is not valid JSON: ' + err.message);
  }

  const current = String(manifest.version || '');
  if (!current) fail('manifest.json has no "version" field.');

  if (versionFile.version !== current) {
    fail(`Version mismatch: manifest.json is ${current} but version.json is ${versionFile.version}. Sync them before releasing.`);
  }
  if (compareVersions(target, current) < 0) {
    fail(`Version cannot go backwards (current ${current}, requested ${target}).`);
  }

  if (gitResult(['rev-parse', '--is-inside-work-tree']) !== 'true') fail('Not a git repository.');

  const branch = gitResult(['branch', '--show-current']);
  if (branch !== 'main') {
    fail(`Releases must run on "main" (currently on "${branch || 'detached HEAD'}").`);
  }

  const tag = 'v' + target;
  if (gitResult(['rev-parse', '-q', '--verify', 'refs/tags/' + tag])) {
    fail(`Tag ${tag} already exists.`);
  }

  const dirty = gitResult(['status', '--porcelain']);
  if (dirty === null) fail('Could not read git status.');
  if (dirty !== '') {
    if (dryRun) {
      console.log('\n  Warning: working tree is dirty; a real release would abort.');
    } else {
      fail('Working tree is not clean. Commit or stash your changes before releasing.');
    }
  }

  const lastTag = gitResult(['describe', '--tags', '--abbrev=0']);
  const notes = gitResult(['log', ...(lastTag ? [lastTag + '..HEAD'] : []), '--pretty=- %s', '-n', '40']) || '';

  const willBump = compareVersions(target, current) > 0;

  console.log('\nRelease plan');
  note(willBump ? `Version: ${current} -> ${target}` : `Version: ${target} (tag current, no bump)`);
  note(`Tag:     ${tag}`);
  note(`Branch:  ${branch}`);
  if (lastTag) note(`Since:   ${lastTag}`);
  if (notes) {
    console.log('\n  Commits in this release:');
    console.log(notes.split('\n').map(line => '    ' + line).join('\n'));
  }

  if (dryRun) {
    console.log('\n(dry run) Nothing was written.\n');
    return;
  }

  if (!assumeYes) {
    if (!process.stdin.isTTY) fail('Refusing to publish in a non-interactive shell. Re-run with --yes.');
    const ok = await confirm(`\nPublish ${tag} (bump files, commit, tag, push)? [y/N] `);
    if (!ok) {
      console.log('Aborted.');
      return;
    }
  }

  if (willBump) {
    manifest.version = target;
    versionFile.version = target;
    fs.writeFileSync(MANIFEST, JSON.stringify(manifest, null, 2) + '\n');
    fs.writeFileSync(VERSION_FILE, JSON.stringify(versionFile, null, 2) + '\n');

    const writtenManifest = String(JSON.parse(fs.readFileSync(MANIFEST, 'utf8')).version);
    const writtenVersion = String(JSON.parse(fs.readFileSync(VERSION_FILE, 'utf8')).version);
    if (writtenManifest !== target || writtenVersion !== target) {
      fail('Version write-back check failed; files not in sync.');
    }

    git(['add', 'manifest.json', 'version.json']);
    git(['commit', '-m', `Release ${tag}`, '--no-gpg-sign'], true);
  }

  git(['tag', '-a', tag, '-m', `Release ${tag}`], true);
  if (willBump) git(['push', 'origin', branch], true);
  git(['push', 'origin', tag], true);

  console.log(`\nDone. Released ${tag}; manifest.json and version.json are in sync.\n`);
  console.log('Next, create the matching GitHub release so the update hint can link to it:');
  console.log(`  ${RELEASES_URL}?tag=${tag}\n`);
}

main();
