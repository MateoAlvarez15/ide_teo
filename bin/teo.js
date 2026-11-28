#!/usr/bin/env node
// teo: varias sesiones de PowerShell con pestañas, dentro de la misma terminal.
// Atajos:  Alt+N nueva | Alt+W cerrar | Alt+1..9 ir a | Alt+, / Alt+. anterior/siguiente | Alt+Q salir
'use strict';
const path = require('path');
const fs = require('fs');
const pty = require('@lydell/node-pty');
const { Terminal } = require('@xterm/headless');

const arg = process.argv.slice(2).find((a) => !a.startsWith('--'));
const cwd = path.resolve(arg || process.cwd());
if (!fs.existsSync(cwd)) { console.error(`La carpeta no existe: ${cwd}`); process.exit(1); }
if (!process.stdin.isTTY || !process.stdout.isTTY) { console.error('teo necesita una terminal interactiva.'); process.exit(1); }

const out = process.stdout;
const sessions = [];
let active = null, counter = 0, renderTimer = null, prev = [];

const size = () => ({ cols: Math.max(20, out.columns), rows: Math.max(5, out.rows - 1) });

function addSession() {
  const { cols, rows } = size();
  const term = new Terminal({ cols, rows, scrollback: 2000, allowProposedApi: true });
  const proc = pty.spawn('powershell.exe', ['-NoLogo'], { name: 'xterm-256color', cols, rows, cwd, env: process.env });
  const s = { id: ++counter, term, proc, title: 'powershell', dead: false };
  proc.onData((d) => { term.write(d, () => { if (s === active) scheduleRender(); }); });
  term.onTitleChange((t) => { s.title = (t.split(/[\\/]/).pop() || t).replace(/\.exe$/i, ''); scheduleRender(); });
  proc.onExit(() => closeSession(s, true));
  sessions.push(s);
  select(s);
}

function select(s) { active = s; prev = []; scheduleRender(); }

function closeSession(s, fromExit) {
  if (s.dead) return; s.dead = true;
  if (!fromExit) { try { s.proc.kill(); } catch { /* ya cerrada */ } }
  const i = sessions.indexOf(s); sessions.splice(i, 1);
  s.term.dispose();
  if (!sessions.length) return quit();
  if (active === s) select(sessions[Math.max(0, i - 1)]);
  else scheduleRender();
}

function quit() {
  for (const s of sessions) { s.dead = true; try { s.proc.kill(); } catch { /* */ } }
  out.write('\x1b[0m\x1b[?1000l\x1b[?1006l\x1b[?25h\x1b[?1049l');
  try { process.stdin.setRawMode(false); } catch { /* */ }
  process.exit(0);
}

// ---------- dibujo ----------
function sgr(cell) {
  const p = [];
  if (cell.isBold()) p.push(1);
  if (cell.isDim()) p.push(2);
  if (cell.isItalic()) p.push(3);
  if (cell.isUnderline()) p.push(4);
  if (cell.isInverse()) p.push(7);
  if (cell.isStrikethrough()) p.push(9);
  if (cell.isFgRGB()) { const c = cell.getFgColor(); p.push(`38;2;${(c >> 16) & 255};${(c >> 8) & 255};${c & 255}`); }
  else if (cell.isFgPalette()) p.push(`38;5;${cell.getFgColor()}`);
  if (cell.isBgRGB()) { const c = cell.getBgColor(); p.push(`48;2;${(c >> 16) & 255};${(c >> 8) & 255};${c & 255}`); }
  else if (cell.isBgPalette()) p.push(`48;5;${cell.getBgColor()}`);
  return `\x1b[0${p.length ? ';' + p.join(';') : ''}m`;
}

let hits = [];
function tabBar() {
  const cols = out.columns, BG = '[48;2;36;38;64m';
  let s = BG, len = 0;
  hits = [];
  sessions.forEach((t, i) => {
    const title = t.title.length > 16 ? t.title.slice(0, 15) + '…' : t.title;
    const label = ` ${i + 1}:${title} `;
    if (len + label.length + 6 > cols - 14) return;
    const on = t === active;
    s += on ? '[48;2;43;45;72;38;2;122;162;247;1m' : '[38;2;154;160;196m';
    s += label;
    hits.push({ x0: len + 1, x1: len + label.length, run: () => select(t) });
    s += (on ? '[22;38;2;247;118;142m' : '[38;2;110;115;160m') + '× ' + (on ? '[48;2;43;45;72m' : '');
    hits.push({ x0: len + label.length + 1, x1: len + label.length + 2, run: () => closeSession(t) });
    s += BG + '[22m ';
    len += label.length + 3;
  });
  s += '[38;2;215;220;240;1m + [22m';
  hits.push({ x0: len + 1, x1: len + 3, run: addSession });
  len += 3;
  const hint = 'Alt+N nueva  Alt+W cerrar ';
  if (len + hint.length < cols) s += '[38;2;110;115;160m' + ' '.repeat(cols - len - hint.length) + hint;
  else s += ' '.repeat(Math.max(0, cols - len));
  return s + '[0m';
}

function render() {
  renderTimer = null;
  if (!active) return;
  const { term } = active;
  const buf = term.buffer.active;
  const { cols, rows } = size();
  let frame = '\x1b[?25l\x1b[?2026h';
  const bar = tabBar();
  if (prev[0] !== bar) { frame += `\x1b[1;1H${bar}`; prev[0] = bar; }
  const cell = buf.getNullCell();
  for (let y = 0; y < rows; y++) {
    const line = buf.getLine(buf.viewportY + y);
    let row = '', last = '';
    if (line) {
      for (let x = 0; x < cols; x++) {
        const c = line.getCell(x, cell);
        if (!c) break;
        const w = c.getWidth();
        if (w === 0) continue;
        const st = sgr(c);
        if (st !== last) { row += st; last = st; }
        row += c.getChars() || ' ';
      }
    }
    row += '\x1b[0m\x1b[K';
    if (prev[y + 1] !== row) { frame += `\x1b[${y + 2};1H${row}`; prev[y + 1] = row; }
  }
  frame += `\x1b[${buf.cursorY + 2};${buf.cursorX + 1}H\x1b[?25h\x1b[?2026l`;
  out.write(frame);
}

function scheduleRender() { if (!renderTimer) renderTimer = setTimeout(render, 8); }

// ---------- entrada ----------
const KEYS = { 'n': () => addSession(), 'w': () => active && closeSession(active), 'q': quit,
  ',': () => cycle(-1), '.': () => cycle(1) };
function cycle(d) { if (!active) return; select(sessions[(sessions.indexOf(active) + d + sessions.length) % sessions.length]); }

process.stdin.setRawMode(true);
process.stdin.on('data', (b) => {
  let d = b.toString('utf8');
  // Clics del ratón (solo se usan en la barra de pestañas)
  d = d.replace(/\[<(\d+);(\d+);(\d+)([Mm])/g, (_m, btn, x, y, k) => {
    if (k === 'M' && btn === '0' && y === '1') { const h = hits.find((o) => x >= o.x0 && x <= o.x1); if (h) h.run(); }
    return '';
  });
  if (!d) return;
  if (d.length === 2 && d[0] === '\x1b') {
    const k = d[1].toLowerCase();
    if (KEYS[k]) return KEYS[k]();
    if (k >= '1' && k <= '9') { if (sessions[k - 1]) select(sessions[k - 1]); return; }
  }
  if (active) active.proc.write(d);
});

out.on('resize', () => {
  const { cols, rows } = size();
  for (const s of sessions) { try { s.term.resize(cols, rows); s.proc.resize(cols, rows); } catch { /* */ } }
  prev = []; out.write('\x1b[2J'); scheduleRender();
});
process.on('exit', () => { out.write('\x1b[?1000l\x1b[?1006l\x1b[?25h\x1b[?1049l'); });

out.write('\x1b[?1049h\x1b[?1000h\x1b[?1006h\x1b[2J');
addSession();
