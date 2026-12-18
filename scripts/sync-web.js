#!/usr/bin/env node
/*
 * Copie propre du front web (dossier www de reference) vers ./www (webDir Capacitor).
 * Exclut tout ce qui ne doit jamais etre embarque dans l'application :
 * secrets, PHP, sauvegardes, pages de test, fichiers d'IDE.
 * Usage : node scripts/sync-web.js [chemin-source]
 * Source par defaut : variable LCV_WWW ou le dossier ../www du projet lecoinventes
 */
const fs = require('fs');
const path = require('path');

const SRC = path.resolve(process.argv[2] || process.env.LCV_WWW || path.join(__dirname, '..', '..', 'www'));
const DEST = path.resolve(__dirname, '..', 'www');

const EXCLUDE_DIRS = new Set(['Claude outputs', 'coverage', '.idea', '.vscode', '.git', 'node_modules', '_sauvegarde', '__MACOSX']);
const EXCLUDE_FILES = new Set(['.DS_Store', 'Thumbs.db', 'test.html', 'chess.html', 'game.html']);
const EXCLUDE_EXT = new Set(['.php', '.sql', '.zip', '.log', '.env', '.map', '.bak', '.md']);

if (!fs.existsSync(SRC)) { console.error('Source introuvable : ' + SRC); process.exit(1); }
if (!fs.existsSync(path.join(SRC, 'index.html'))) { console.error('index.html absent de la source : ' + SRC); process.exit(1); }

fs.rmSync(DEST, { recursive: true, force: true });
fs.mkdirSync(DEST, { recursive: true });

let count = 0;
(function walk(from, to) {
  for (const e of fs.readdirSync(from, { withFileTypes: true })) {
    if (e.isDirectory()) {
      if (EXCLUDE_DIRS.has(e.name)) continue;
      const d = path.join(to, e.name);
      fs.mkdirSync(d, { recursive: true });
      walk(path.join(from, e.name), d);
    } else if (e.isFile()) {
      if (EXCLUDE_FILES.has(e.name)) continue;
      if (EXCLUDE_EXT.has(path.extname(e.name).toLowerCase())) continue;
      fs.copyFileSync(path.join(from, e.name), path.join(to, e.name));
      count++;
    }
  }
})(SRC, DEST);
console.log('Copie terminee : ' + count + ' fichiers depuis ' + SRC);
