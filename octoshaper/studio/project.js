// The project panel: the files of the project, as a tree, beside the documents. A project is a
// folder of .octo files or an engine's project over the live link (the desktop app), or the samples
// (both editions). A click opens a file; the ones open are marked, the one in front is bold. A
// project can give its folders and files names to show (labels), a line about each file (notes),
// and keep them in its own order (ordered) rather than sorted by name.

const h = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

export class ProjectPanel {
  // host: { open(path), close(), refresh(), toggled() }
  constructor(el, host) {
    this.el = el;
    this.host = host;
    this.project = null;
    this.files = [];
    this.open = new Set();
    this.active = null;
    this.shut = new Set();    // folders folded away
    this.filter = '';
    el.innerHTML = `
      <div class="project-head">
        <div class="project-name"></div>
        <button class="icon small project-refresh" title="Read the folder again">⟳</button>
        <button class="icon small project-close" title="Close the project">×</button>
      </div>
      <div class="project-where"></div>
      <input class="project-filter" placeholder="Find a file" spellcheck="false">
      <div class="project-tree" role="tree"></div>`;
    el.querySelector('.project-close').addEventListener('click', () => host.close());
    el.querySelector('.project-refresh').addEventListener('click', () => host.refresh());
    el.querySelector('.project-filter').addEventListener('input', e => { this.filter = e.target.value.toLowerCase(); this.render(); });
  }

  set({ project, files, open, active, hidden = false }) {
    this.project = project;
    if (files) this.files = files;
    if (open) this.open = new Set(open);
    this.active = active || null;
    this.el.hidden = !project || hidden;
    document.body.classList.toggle('has-project', !!project && !hidden);
    this.render();
  }

  render() {
    const p = this.project;
    if (!p) return;
    this.el.querySelector('.project-name').textContent = p.name;
    this.el.querySelector('.project-name').title = p.root;
    // who gets the edits: every engine with this project, the editor and a game running from it alike
    const f = p.followers || [];
    const and = l => l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} and ${l[l.length - 1]}`;
    const where = this.el.querySelector('.project-where');
    where.textContent = f.length ? `Edits show live in ${and(f)}` : p.engine ? `Linked to ${p.engine} (not connected)` : p.samples ? p.about : 'Folder';
    where.title = f.length ? 'Each edit here shows at once in these, before it is saved. Saving writes the file, which the engine imports.' : '';
    where.classList.toggle('linked', f.length > 0);
    this.el.querySelector('.project-refresh').hidden = !!p.engine || !!p.samples;
    this.el.querySelector('.project-close').title = p.samples ? 'Close the samples project (the samples stay open)' : 'Close the project';
    this.el.classList.toggle('samples', !!p.samples);
    const labels = p.labels || {}, notes = p.notes || {};
    const rank = new Map(p.ordered ? this.files.map((f, k) => [f, k]) : []);
    const root = p.root.replace(/\\/g, '/').replace(/\/+$/, '') + '/';
    const rel = f => (f.startsWith(root) ? f.slice(root.length) : f.split('/').pop());
    // a tree of the files' folders
    const tree = { dirs: new Map(), files: [] };
    for (const f of this.files) {
      const r = rel(f);
      if (this.filter && !`${r} ${labels[f] || ''} ${notes[f] || ''}`.toLowerCase().includes(this.filter)) continue;
      const parts = r.split('/');
      let node = tree;
      for (const d of parts.slice(0, -1)) {
        if (!node.dirs.has(d)) node.dirs.set(d, { dirs: new Map(), files: [] });
        node = node.dirs.get(d);
      }
      node.files.push({ path: f, name: labels[f] || parts[parts.length - 1].replace(/\.octo$/, ''), note: notes[f] || '' });
    }
    const box = this.el.querySelector('.project-tree');
    box.textContent = '';
    if (!this.files.length) { box.append(h('div', 'project-empty', p.engine ? 'The project has no .octo files yet.' : 'The folder has no .octo files.')); return; }
    const walk = (node, depth, prefix) => {
      const first = n => Math.min(...n.files.map(f => rank.get(f.path) ?? Infinity), ...[...n.dirs.values()].map(first));
      const dirs = [...node.dirs];
      if (p.ordered) dirs.sort((a, b) => first(a[1]) - first(b[1])); else dirs.sort((a, b) => a[0].localeCompare(b[0]));
      for (const [name, sub] of dirs) {
        const key = prefix + name + '/';
        const row = h('div', 'project-row dir' + (this.shut.has(key) && !this.filter ? ' shut' : ''));
        row.style.paddingLeft = `${8 + depth * 14}px`;
        row.append(h('span', 'twisty', this.shut.has(key) && !this.filter ? '▸' : '▾'), h('span', 'pname', labels[key.slice(0, -1)] || name));
        row.addEventListener('click', () => { if (this.shut.has(key)) this.shut.delete(key); else this.shut.add(key); this.render(); });
        box.append(row);
        if (!this.shut.has(key) || this.filter) walk(sub, depth + 1, key);
      }
      const files = p.ordered ? node.files.sort((a, b) => (rank.get(a.path) ?? 0) - (rank.get(b.path) ?? 0)) : node.files.sort((a, b) => a.name.localeCompare(b.name));
      for (const f of files) {
        const row = h('div', 'project-row file' + (this.open.has(f.path) ? ' open' : '') + (this.active === f.path ? ' active' : ''));
        row.style.paddingLeft = `${8 + depth * 14}px`;
        row.setAttribute('role', 'treeitem');
        row.title = f.note || f.path;
        const name = h('span', 'pname', f.name);
        if (f.note) { name.append(h('small', 'pnote', f.note)); row.classList.add('noted'); }
        row.append(h('span', 'dot'), name);
        row.addEventListener('click', () => this.host.open(f.path));
        box.append(row);
      }
    };
    walk(tree, 0, '');
  }
}
