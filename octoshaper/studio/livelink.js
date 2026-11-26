// The live link, the studio page's side (the desktop app only). Engine editors connected to the app
// (desktop/src/link.rs) follow each open file as it is edited, before it is saved; a param moved by a
// tool in an engine comes back here as an edit of that file, one step to undo.
//
// The Engines button in the toolbar says who is connected; clicking it offers each engine's project:
// opening one closes the files open here and opens every .octo file of that project, so the studio
// shows what the engine has. "Edit in OctoShaper Studio" in an engine does the same, on that file.

import * as P from './platform.js?v=d3fc32ef92';

const QUIET_MS = 120;   // a file is sent this long after the last keystroke

export async function connectLink({ docs, toast, popup, project, openProject, closeProject, openInProject, projectFiles, projectChanged }, button) {
  if (!P.desktop || !window.__TAURI__ || !window.__TAURI__.event) return null;
  const { listen } = window.__TAURI__.event;
  const timers = new Map();
  const sent = new Map();   // path -> the text last sent
  let peers = [], listening = true;

  const pathOf = doc => doc && doc.ref && doc.ref.kind === 'path' ? String(doc.ref.path).replace(/\\/g, '/') : null;
  const docOf = path => [...docs.values()].find(d => pathOf(d) === path);

  const send = doc => {
    const path = pathOf(doc);
    if (!path || doc.diags.length) return;   // a file with errors is not sent: engines keep the last good one
    const text = doc.text;
    if (sent.get(path) === text) return;
    sent.set(path, text);
    P.invoke('link_file', { path, text }).catch(() => {});
  };

  const show = () => {
    button.hidden = false;
    const cur = project();
    button.classList.toggle('on', peers.length > 0);
    button.classList.toggle('linked', !!(cur && cur.engine && peers.some(p => p.root === cur.root)));
    button.classList.toggle('off', !listening);
    const linked = cur && cur.engine && peers.find(p => p.root === cur.root);
    button.querySelector('span').textContent = linked ? `${cur.engine}: ${cur.name}` : peers.length ? `Engines ${peers.length}` : 'Engines';
    button.title = !listening ? 'The live link is off: another OctoShaper window has it'
      : peers.length ? peers.map(p => `${p.name}${p.files && p.files.length ? `: ${p.files.length} file${p.files.length > 1 ? 's' : ''}` : ''}`).join('\n') + '\nClick to link to an engine\'s project.'
      : 'No engine is connected. Open a Unity or Godot project with the OctoShaper package: its editor connects by itself.';
  };

  // an engine's project: its name is what follows the engine in its hello ("Unity 6000.3, Island")
  const projectOf = p => ({ name: (p.name.includes(', ') ? p.name.slice(p.name.indexOf(', ') + 2) : p.root.split('/').filter(Boolean).pop() || p.name).replace(/ \(running\)$/, ''), root: p.root, engine: p.name.split(',')[0] });
  // a running game (not an editor): it follows the files, and has no project to link to
  const isGame = p => /\(running\)$/.test(p.name);
  // "Godot 4.7, Island" -> "the Godot editor"; "Godot game, Island (running)" -> "the running Godot game"
  const followerName = p => isGame(p) ? `the running ${p.name.split(' ')[0]} game` : `the ${p.name.split(' ')[0]} editor`;
  const linkedTo = p => { const cur = project(); return !!(cur && cur.engine && cur.root === p.root); };

  button.addEventListener('click', () => {
    if (!listening) return toast('The live link is off in this window: another OctoShaper window has it.');
    if (!peers.length) return toast('No engine is connected. Unity and Godot editors with the OctoShaper package connect by themselves: open one, then pick it here to edit its files, which it shows as you edit them.', { ms: 8000 });
    const r = button.getBoundingClientRect();
    const items = [];
    for (const p of peers.filter(q => !isGame(q))) {
      const pr = projectOf(p);
      if (!p.root) { items.push({ label: `${p.name}: no project yet`, enabled: false }); continue; }
      items.push({ label: linkedTo(p) ? `${pr.name} (${pr.engine}): linked` : `Link to ${pr.name} (${pr.engine}, ${p.files.length} file${p.files.length === 1 ? '' : 's'})`, checked: linkedTo(p), run: () => linkedTo(p) ? null : openProject(pr, p.files) });
    }
    // running games: linking to one shows its project too; it follows the files as they are edited
    const games = peers.filter(isGame);
    if (games.length) items.push('-');
    for (const g of games) {
      const pr = projectOf(g);
      if (!g.root) { items.push({ label: `${g.name}: follows the files open here`, enabled: false }); continue; }
      items.push({ label: linkedTo(g) ? `${pr.name} (running ${pr.engine.replace(/ game$/, '')} game): linked` : `Link to ${pr.name} (running ${pr.engine.replace(/ game$/, '')} game)`, checked: linkedTo(g), run: () => linkedTo(g) ? null : openProject(pr, g.files) });
    }
    const cur = project();
    if (cur) {
      const f = peers.filter(q => q.root === cur.root).map(followerName);
      if (f.length) items.push('-', { label: `Your edits show in ${joinAnd(f)}`, enabled: false });
    }
    if (cur && cur.engine) items.push('-', { label: `Close ${cur.name}`, run: closeProject });
    popup(items, null, { x: r.left, y: r.bottom + 4 });
  });

  // "Edit in OctoShaper Studio" in an engine: its project here, with that file in front
  const openFrom = async m => {
    const p = m.root ? { name: m.engine, root: m.root, files: m.files || [] } : peers.find(q => q.name === m.engine);
    if (p && p.root) await openProject(projectOf(p), p.files.includes(m.path) ? p.files : [...p.files, m.path], m.path);
    else await openInProject(m.path);
  };

  // a param moved in an engine: an edit of the file, merged into one undo step while it moves
  await listen('octo-link', ({ payload: m }) => {
    if (m.type === 'open') { openFrom(m); return; }
    if (m.type !== 'param') return;
    const doc = docOf(m.path);
    if (!doc || doc.diags.length) return;
    const p = doc.doc.params.find(q => q.name === m.name);
    if (!p) return;
    const v = m.values;
    const g = doc.graph;
    {
      if (p.kind === 'number') g.setParam(m.name, v[0]);
      else if (p.kind === 'points') g.setPoints(m.name, chunks(v, 3));
      else if (p.kind === 'curve') g.setCurve(m.name, chunks(v, 2));
      else if (p.kind === 'cells') g.setCells(m.name, chunks(v, 4));
      else if (p.kind === 'vector') g.setVector(m.name, v.slice(0, 3));
      else if (p.kind === 'bounds') g.setBounds(m.name, v.slice(0, 6));
    }
    doc.refresh({ rebuild: true, kind: 'link:' + m.name });
    sent.set(m.path, doc.text);   // the engine has it already
  });
  await listen('octo-link-peers', ({ payload }) => {
    peers = payload.peers || []; listening = payload.listening !== false; show();
    // the linked engine's files, as they are now; and whether it is still there
    const cur = project();
    if (cur) {
      // every engine with this project gets the edits: the editor, and a game running from it
      cur.followers = peers.filter(q => q.root === cur.root).map(followerName);
      const p = peers.find(q => q.root === cur.root && !isGame(q)) || peers.find(q => q.root === cur.root);
      if (cur.engine) cur.connected = !!p;
      if (cur.engine && p) projectFiles(p.root, p.files); else projectChanged();
    }
  });

  try { const s = await P.invoke('link_status'); peers = s.peers || []; listening = s.listening !== false; } catch { /* an older app */ }
  show();
  for (const d of docs.values()) send(d);

  return {
    // a document changed: its text goes out a moment after the last change
    changed(doc, what) {
      show();
      if (what !== 'text' && what !== 'typing' && what !== 'saved') return;
      clearTimeout(timers.get(doc.id));
      timers.set(doc.id, setTimeout(() => send(doc), QUIET_MS));
    },
    // a document closed: engines go back to the file on disk
    closed(doc) {
      const path = pathOf(doc);
      clearTimeout(timers.get(doc.id));
      if (!path) return;
      sent.delete(path);
      P.invoke('link_closed', { path }).catch(() => {});
    },
  };
}

const chunks = (v, n) => { const out = []; for (let i = 0; i + n <= v.length; i += n) out.push(Array.from(v.slice(i, i + n))); return out; };

const joinAnd = l => l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} and ${l[l.length - 1]}`;
export { joinAnd };
