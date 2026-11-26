// The tour: a first look at the studio, one step at a time, on a copy of the Hello sample. Each
// step lights up one part of the window and says what it is; most ask for one small thing to try
// (orbit the model, drag a param, pick a node, change a number in the code) and tick it off when
// it is done, but Next is never held back. Help ▸ Take the tour runs it again; the first visit
// starts it by itself (the note about this early version comes after it). The tour never edits anything itself, apart from opening the sample.
//
// host: { open(): Promise<doc>, doc(): the active document, show(doc, kind): its panel, brought to
//         the front, openSamples(), keyLabel(key), done(how) }

const h = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };

function steps(host) {
  const k = host.keyLabel;
  return [
    {
      title: 'Welcome to OctoShaper Studio',
      body: `<p>OctoShaper builds 3D models from a <b>graph of steps</b>: start from a box, cut it, copy it, shape it, paint it. Change a number anywhere and the whole model is made again.</p>
             <p>This tour takes two minutes. It has opened the <b>Hello, box</b> sample, and shows you around it.</p>`,
      center: true,
      next: 'Start the tour',
    },
    {
      title: 'The 3D view',
      body: `<p>This is the model the file makes. <b>Drag</b> to turn around it, <b>scroll</b> to zoom, and drag with the <b>right button</b> (or hold Space) to pan.</p>`,
      task: 'Turn the model around.',
      target: d => host.show(d, 'view').querySelector('.view3d'),
      start: d => ({ yaw: d.viewport.view.yaw, pitch: d.viewport.view.pitch }),
      done: (d, s) => Math.abs(d.viewport.view.yaw - s.yaw) + Math.abs(d.viewport.view.pitch - s.pitch) > 0.3,
    },
    {
      title: 'Params',
      body: `<p>Params are the knobs of a file: the numbers it is meant to be changed by. Each one is a <code>param</code> line in the code.</p>`,
      task: 'Drag the floors slider.',
      target: d => host.show(d, 'view').querySelector('.params-panel'),
      start: d => d.text.match(/^param floors.*$/m)?.[0],
      done: (d, s) => d.text.match(/^param floors.*$/m)?.[0] !== s,
    },
    {
      title: 'The graph',
      body: `<p>Each node is one step, and wires carry shapes from left to right: <b>box</b> makes a box, <b>split</b> cuts it into floors, <b>rotate</b> turns each floor, and so on to <b>output</b>.</p>
             <p>Pick a node and the 3D view shows what comes out of it.</p>`,
      task: 'Click a node, such as levels.',
      target: d => host.show(d, 'graph').querySelector('.graph-view'),
      start: () => null,
      done: d => !!d.selectedName,
    },
    {
      title: 'Settings are formulas',
      body: `<p>A node's settings can be numbers, params or formulas. In <b>turned</b>, <code>y: i * twist</code> turns floor number <code>i</code> by <code>twist</code> degrees, so each floor turns a little more than the one below.</p>
             <p>Type in any setting, or drag its label to scrub it.</p>`,
      target: d => host.show(d, 'graph').querySelector('.graph-view'),
    },
    {
      title: 'The code',
      body: `<p>The same graph, as text: one line per node, <code>name = node(inputs, setting: value)</code>. This text <b>is</b> the .octo file. Edit either view and the other follows.</p>`,
      task: 'Change a number in the code.',
      target: d => host.show(d, 'code').querySelector('.code-view'),
      start: d => d.text,
      done: (d, s) => d.text !== s,
    },
    {
      title: 'Add a node',
      body: `<p><b>Double-click</b> empty space in the graph, or press <b>Tab</b>, to add a node. Type to find one: <code>jitter</code> shakes shapes about, <code>color</code> paints them, <code>scatter</code> puts points on their faces.</p>
             <p>Drag from a node's right edge to another's input to wire them, then wire the last one into <b>output</b>. Every node has a card with an example: hover a node's name in the list.</p>`,
      target: d => host.show(d, 'graph').querySelector('.graph-view'),
    },
    {
      title: 'Arrange the windows',
      body: `<p>Each file has a Code, a Graph and a 3D tab. Drag tabs to move them or split a group; the <b>View</b> menu shows the Image tab (for image nodes and painting) and the Draw tab (for points and curves).</p>`,
      target: () => document.querySelector('#menubar'),
    },
    {
      title: 'Export',
      body: `<p>When it looks right, <b>Export</b> it: glTF (<code>.glb</code> or <code>.gltf</code>) for Blender, Unity, Godot and the web, or a picture. What you export is yours to use for anything.</p>`,
      target: () => document.querySelector('#export-btn'),
    },
    {
      title: 'Learn from the samples',
      body: `<p>The <b>samples project</b> has a sample for each part of OctoShaper, from a single box to a hand-painted diorama: shapes and custom geometry, instancing and growth, images and materials, handles in the 3D view and building by hand. Open one, change it, and Save as to keep your copy.</p>
             <p><b>${k('Mod+K')}</b> finds any command, and <b>Help</b> has the OctoLang guide and this tour.</p>`,
      center: true,
      next: 'Open the samples',
      last: true,
    },
  ];
}

export class Tour {
  constructor(host) {
    this.host = host;
    this.steps = steps(host);
    this.at = -1;
    this.doc = null;
  }

  async start(from = 0) {
    this.build();
    await this.go(from);
  }

  build() {
    this.el = h('div', 'tour');
    this.hole = h('div', 'tour-hole');
    this.card = h('div', 'tour-card');
    this.card.setAttribute('role', 'dialog');
    this.card.setAttribute('aria-live', 'polite');
    this.el.append(this.hole, this.card);
    document.body.append(this.el);
    this.key = e => {
      if (e.key === 'Escape' && !e.target.closest('input, textarea, [contenteditable]')) { e.preventDefault(); this.end('closed'); }
    };
    addEventListener('keydown', this.key, true);
    const tick = () => { if (!this.el) return; this.place(); this.check(); this.raf = requestAnimationFrame(tick); };
    this.raf = requestAnimationFrame(tick);
  }

  async go(i) {
    const s = this.steps[i];
    if (!s) return;
    // the sample opens as the tour starts, and again if it was closed on the way
    if (!this.doc || this.doc.closed) this.doc = await this.host.open();
    this.at = i;
    this.ticked = false;
    this.state = s.start && this.doc ? s.start(this.doc) : null;
    const n = this.steps.length;
    this.card.className = 'tour-card' + (s.center ? ' center' : '');
    this.card.innerHTML = `
      <div class="tour-top"><span class="tour-count">${i ? `${i} of ${n - 1}` : 'Tour'}</span><button class="icon small tour-x" title="Leave the tour (Escape)">×</button></div>
      <h3>${s.title}</h3>
      <div class="tour-body">${s.body}</div>
      ${s.task ? `<div class="tour-task"><span class="tour-tick"></span><span>${s.task}</span></div>` : ''}
      <div class="tour-foot">
        ${i > 1 ? '<button class="small tour-back">Back</button>' : i === 0 ? '<button class="small tour-skip">Not now</button>' : ''}
        <span class="spacer"></span>
        <div class="tour-dots">${this.steps.slice(1).map((_, k) => `<i class="${k + 1 === i ? 'on' : k + 1 < i ? 'past' : ''}"></i>`).join('')}</div>
        <span class="spacer"></span>
        <button class="primary small tour-next">${s.next || 'Next'}</button>
      </div>`;
    this.card.querySelector('.tour-x').addEventListener('click', () => this.end(i === 0 ? 'not now' : 'closed'));
    this.card.querySelector('.tour-back')?.addEventListener('click', () => this.go(i - 1));
    this.card.querySelector('.tour-skip')?.addEventListener('click', () => this.end('not now'));
    this.card.querySelector('.tour-next').addEventListener('click', async () => {
      if (s.last) { this.end('finished'); this.host.openSamples(); return; }
      await this.go(i + 1);
    });
    this.place();
    this.card.querySelector('.tour-next').focus({ preventScroll: true });
  }

  target() {
    const s = this.steps[this.at];
    if (!s || s.center || !s.target || !this.doc || this.doc.closed) return null;
    try { const e = s.target(this.doc); return e && e.offsetParent !== null ? e : null; } catch { return null; }
  }

  // the light follows its target as the window changes; the card sits beside it, on the side with room
  place() {
    const t = this.target();
    const W = innerWidth, H = innerHeight, pad = 6, gap = 14;
    const cw = this.card.offsetWidth, ch = this.card.offsetHeight;
    if (!t) {
      this.hole.style.cssText = `left:${W / 2}px; top:${H / 2}px; width:0; height:0;`;
      this.card.style.left = `${Math.max(12, (W - cw) / 2)}px`;
      this.card.style.top = `${Math.max(12, (H - ch) / 2)}px`;
      return;
    }
    const r = t.getBoundingClientRect();
    const x = Math.max(4, r.left - pad), y = Math.max(4, r.top - pad);
    const w = Math.min(W - 4, r.right + pad) - x, hh = Math.min(H - 4, r.bottom + pad) - y;
    this.hole.style.cssText = `left:${x}px; top:${y}px; width:${w}px; height:${hh}px;`;
    // right, left, below, above; else inside the target, at its bottom
    const fits = [
      [x + w + gap, y, W - (x + w + gap) >= cw + 12],
      [x - gap - cw, y, x - gap - cw >= 12],
      [x, y + hh + gap, H - (y + hh + gap) >= ch + 12],
      [x, y - gap - ch, y - gap - ch >= 12],
    ].find(f => f[2]) || [x + w - cw - 16, y + hh - ch - 16];
    this.card.style.left = `${Math.min(Math.max(12, fits[0]), W - cw - 12)}px`;
    this.card.style.top = `${Math.min(Math.max(12, fits[1]), H - ch - 12)}px`;
  }

  check() {
    const s = this.steps[this.at];
    if (!s || !s.done || this.ticked || !this.doc || this.doc.closed) return;
    let ok = false;
    try { ok = s.done(this.doc, this.state); } catch { ok = false; }
    if (!ok) return;
    this.ticked = true;
    this.card.querySelector('.tour-task')?.classList.add('done');
    this.card.querySelector('.tour-next')?.classList.add('ready');
  }

  end(how) {
    if (!this.el) return;
    cancelAnimationFrame(this.raf);
    removeEventListener('keydown', this.key, true);
    this.el.remove();
    this.el = null;
    this.host.done(how, this.at);
  }
}
