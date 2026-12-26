/* Local study notebook. Pointer Events preserve pen pressure and tablet input. */
const MateNotes = (() => {
  const $ = id => document.getElementById(id);
  const W = 1000,
    H = 1414;
  const copy = value => JSON.parse(JSON.stringify(value));
  const blank = () => ({ text: '', strokes: [], formulas: [] });
  let pages = [blank()],
    index = 0,
    mode = 'text',
    changed = false,
    scale = 1,
    swapped = false,
    ratio = 50;
  let undo = [],
    redo = [],
    selected = null,
    editing = null;
  const page = () => pages[index];
  const status = message => {
    $('notes-status').textContent = message;
  };
  function mark() {
    changed = true;
    status('Modifiche non salvate. Salva gli appunti per conservarle.');
  }
  function checkpoint() {
    undo.push(copy(page()));
    if (undo.length > 40) undo.shift();
    redo = [];
  }
  function fit() {
    const width = $('notes-sheet-wrap').clientWidth;
    if (width < 1) return;
    scale = width / W;
    $('notes-sheet').style.transform = `scale(${scale})`;
    $('notes-sheet-wrap').style.height = H * scale + 'px';
  }
  const observer = new ResizeObserver(fit);
  observer.observe($('notes-sheet-wrap'));

  class InkPad {
    constructor(
      canvas,
      getStrokes,
      onChange,
      {
        white = false,
        enabled = () => true,
        eraser = () => false,
        before = () => {},
        penOnly = () => false,
      } = {}
    ) {
      this.canvas = canvas;
      this.getStrokes = getStrokes;
      this.onChange = onChange;
      this.options = { white, enabled, eraser, before, penOnly };
      this.active = null;
      canvas.addEventListener('pointerdown', e => this.start(e));
      canvas.addEventListener('pointermove', e => this.move(e));
      canvas.addEventListener('pointerup', e => this.end(e));
      canvas.addEventListener('pointercancel', e => this.cancel(e));
      canvas.addEventListener('lostpointercapture', e => {
        if (this.active?.id === e.pointerId) this.cancel(e);
      });
      this.redraw();
    }
    point(e) {
      const rect = this.canvas.getBoundingClientRect();
      return {
        x: Math.max(
          0,
          Math.min(this.canvas.width, ((e.clientX - rect.left) * this.canvas.width) / rect.width)
        ),
        y: Math.max(
          0,
          Math.min(this.canvas.height, ((e.clientY - rect.top) * this.canvas.height) / rect.height)
        ),
        p: e.pointerType === 'pen' ? Math.max(0.1, e.pressure || 0.1) : 0.7,
      };
    }
    start(e) {
      if (
        this.active ||
        !this.options.enabled() ||
        (this.options.penOnly() && e.pointerType !== 'pen') ||
        (e.pointerType === 'touch' && $('notes-pen-only').checked) ||
        !e.isPrimary
      )
        return;
      if (e.button !== 0 && e.button !== 5) return;
      e.preventDefault();
      this.canvas.setPointerCapture(e.pointerId);
      const erase = this.options.eraser() || e.button === 5;
      this.active = {
        id: e.pointerId,
        erase,
        points: [this.point(e)],
        color: this.options.white ? '#111111' : $('notes-color').value,
        width: this.options.white ? 3 : Number($('notes-size').value),
      };
      if (erase) this.eraseAt(this.point(e));
      else this.redraw();
    }
    eraseAt(point) {
      const strokes = this.getStrokes();
      const hit = strokes.findIndex(s =>
        s.points.some(p => Math.hypot(p.x - point.x, p.y - point.y) < 18 + s.width)
      );
      if (hit < 0) return;
      this.options.before();
      strokes.splice(hit, 1);
      this.onChange();
      this.redraw();
    }
    move(e) {
      if (this.active?.id !== e.pointerId) return;
      e.preventDefault();
      const samples = e.getCoalescedEvents?.();
      for (const sample of samples?.length ? samples : [e]) {
        const point = this.point(sample);
        if (this.active.erase) this.eraseAt(point);
        else this.active.points.push(point);
      }
      this.redraw();
    }
    end(e) {
      if (this.active?.id !== e.pointerId) return;
      if (!this.active.erase) {
        this.active.points.push(this.point(e));
        this.options.before();
        const { points, color, width } = this.active;
        this.getStrokes().push({ points, color, width });
        this.onChange();
      }
      this.active = null;
      this.redraw();
    }
    cancel(e) {
      if (this.active?.id === e.pointerId) {
        this.active = null;
        this.redraw();
      }
    }
    redraw() {
      const ctx = this.canvas.getContext('2d');
      ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
      if (this.options.white) {
        ctx.fillStyle = 'white';
        ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
      }
      for (const stroke of this.getStrokes()) InkPad.draw(ctx, stroke);
      if (this.active && !this.active.erase) InkPad.draw(ctx, this.active);
    }
    static draw(ctx, stroke) {
      const { points, color, width } = stroke;
      if (!points.length) return;
      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      if (points.length === 1) {
        ctx.beginPath();
        ctx.arc(points[0].x, points[0].y, width / 2, 0, Math.PI * 2);
        ctx.fill();
        return;
      }
      for (let i = 1; i < points.length; i++) {
        ctx.lineWidth = width * (0.3 + (0.7 * (points[i].p + points[i - 1].p)) / 2);
        ctx.beginPath();
        ctx.moveTo(points[i - 1].x, points[i - 1].y);
        ctx.lineTo(points[i].x, points[i].y);
        ctx.stroke();
      }
    }
  }
  const ink = new InkPad($('notes-ink'), () => page().strokes, mark, {
    enabled: () => mode === 'pen' || mode === 'erase',
    eraser: () => mode === 'erase',
    before: checkpoint,
    penOnly: () => $('notes-pen-only').checked,
  });
  function setMode(value) {
    mode = value;
    $('notes-sheet').dataset.mode = mode;
    $('notes-text').contentEditable = mode === 'text' ? 'plaintext-only' : 'false';
    document
      .querySelectorAll('[data-note-mode]')
      .forEach(b => b.setAttribute('aria-pressed', String(b.dataset.noteMode === mode)));
  }
  document
    .querySelectorAll('[data-note-mode]')
    .forEach(b => (b.onclick = () => setMode(b.dataset.noteMode)));
  $('notes-text').addEventListener('input', () => {
    checkpoint();
    page().text = $('notes-text').innerText;
    mark();
    if ($('notes-text').scrollHeight > $('notes-text').clientHeight + 2)
      status(
        'Il testo supera questo foglio. Usa “＋ Pagina” per continuare senza tagli nella stampa.'
      );
  });
  $('notes-text').addEventListener('paste', e => {
    e.preventDefault();
    document.execCommand('insertText', false, e.clipboardData.getData('text/plain'));
  });
  function formulaHTML(latex) {
    return katex.renderToString(latex, {
      displayMode: true,
      throwOnError: true,
      trust: false,
      maxExpand: 500,
      maxSize: 20,
      strict: 'warn',
    });
  }
  function renderFormulas() {
    $('notes-formulas').replaceChildren();
    page().formulas.forEach((formula, i) => {
      const card = document.createElement('div');
      card.className = 'note-formula';
      card.style.left = formula.x + 'px';
      card.style.top = formula.y + 'px';
      card.style.fontSize = formula.size + 'px';
      card.dataset.formula = String(i);
      card.tabIndex = 0;
      const math = document.createElement('div');
      math.className = 'note-formula-math';
      math.innerHTML = formulaHTML(formula.latex);
      card.append(math);
      const tools = document.createElement('div');
      tools.className = 'note-formula-tools';
      const button = (label, title, fn) => {
        const b = document.createElement('button');
        b.textContent = label;
        b.type = 'button';
        b.title = title;
        b.setAttribute('aria-label', title);
        b.onclick = fn;
        tools.append(b);
        return b;
      };
      const handle = button('↔', 'Sposta questa formula', () => setMode('move'));
      button('✎', 'Modifica questa formula', () => openFormula(i));
      button('A−', 'Riduci formula', () => {
        checkpoint();
        formula.size = Math.max(16, formula.size - 4);
        mark();
        renderFormulas();
      });
      button('A+', 'Ingrandisci formula', () => {
        checkpoint();
        formula.size = Math.min(72, formula.size + 4);
        mark();
        renderFormulas();
      });
      button('×', 'Elimina questa formula', () => {
        checkpoint();
        page().formulas.splice(i, 1);
        mark();
        renderFormulas();
      });
      card.append(tools);
      $('notes-formulas').append(card);
      const down = e => {
        if (e.button !== 0 || (e.target.closest('button') && e.target !== handle)) return;
        if (mode !== 'move' && e.target !== handle) return;
        e.preventDefault();
        setMode('move');
        card.classList.add('selected');
        selected = i;
        const start = { x: e.clientX, y: e.clientY, fx: formula.x, fy: formula.y };
        let moved = false;
        const target = e.target === handle ? handle : card;
        target.setPointerCapture(e.pointerId);
        const move = event => {
          if (event.pointerId !== e.pointerId) return;
          if (!moved) {
            checkpoint();
            moved = true;
          }
          formula.x = Math.max(
            0,
            Math.min(W - card.offsetWidth, start.fx + (event.clientX - start.x) / scale)
          );
          formula.y = Math.max(
            0,
            Math.min(H - card.offsetHeight, start.fy + (event.clientY - start.y) / scale)
          );
          card.style.left = formula.x + 'px';
          card.style.top = formula.y + 'px';
        };
        const end = () => {
          target.removeEventListener('pointermove', move);
          target.removeEventListener('pointerup', end);
          target.removeEventListener('pointercancel', end);
          if (moved) mark();
        };
        target.addEventListener('pointermove', move);
        target.addEventListener('pointerup', end, { once: true });
        target.addEventListener('pointercancel', end, { once: true });
      };
      card.addEventListener('pointerdown', down);
      card.onkeydown = e => {
        if (e.key === 'Enter') {
          e.preventDefault();
          openFormula(i);
          return;
        }
        if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return;
        e.preventDefault();
        checkpoint();
        formula.x = Math.max(
          0,
          Math.min(
            W - card.offsetWidth,
            formula.x + (e.key === 'ArrowRight' ? 10 : e.key === 'ArrowLeft' ? -10 : 0)
          )
        );
        formula.y = Math.max(
          0,
          Math.min(
            H - card.offsetHeight,
            formula.y + (e.key === 'ArrowDown' ? 10 : e.key === 'ArrowUp' ? -10 : 0)
          )
        );
        mark();
        card.style.left = formula.x + 'px';
        card.style.top = formula.y + 'px';
      };
    });
  }
  function renderPage() {
    $('notes-text').innerText = page().text;
    ink.redraw();
    renderFormulas();
    $('notes-page-label').textContent = `Pagina ${index + 1} di ${pages.length}`;
    $('notes-prev').disabled = index === 0;
    $('notes-next').disabled = index === pages.length - 1;
    fit();
  }
  function turn(delta) {
    closeFormula();
    index += delta;
    undo = [];
    redo = [];
    selected = null;
    renderPage();
    $('notes-scroll').scrollTop = 0;
  }
  $('notes-prev').onclick = () => {
    if (index > 0) turn(-1);
  };
  $('notes-next').onclick = () => {
    if (index < pages.length - 1) turn(1);
  };
  $('notes-new').onclick = () => {
    if (pages.length >= 100) {
      status('Hai raggiunto 100 pagine. Salva e apri un nuovo quaderno di appunti.');
      return;
    }
    pages.push(blank());
    mark();
    turn(pages.length - 1 - index);
  };
  function history(from, to) {
    if (!from.length) return;
    to.push(copy(page()));
    pages[index] = from.pop();
    mark();
    renderPage();
  }
  $('notes-undo').onclick = () => history(undo, redo);
  $('notes-redo').onclick = () => history(redo, undo);
  $('notes-pane').addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && ['z', 'y'].includes(e.key.toLowerCase())) {
      e.preventDefault();
      if (e.key.toLowerCase() === 'y' || e.shiftKey) history(redo, undo);
      else history(undo, redo);
    }
  });

  function layout() {
    const split = $('study-split');
    split.classList.toggle('swapped', swapped);
    split.style.setProperty('--notes-share', ratio + 'fr');
    split.style.setProperty('--pdf-share', 100 - ratio + 'fr');
    $('study-width').value = ratio;
    $('study-width-label').textContent = ratio + '%';
    $('study-divider').setAttribute('aria-valuenow', ratio);
  }
  $('study-swap').onclick = () => {
    swapped = !swapped;
    layout();
  };
  $('study-width').oninput = e => {
    ratio = Number(e.target.value);
    layout();
  };
  $('study-height').oninput = e =>
    $('study-split').style.setProperty('--study-height', e.target.value + 'px');
  $('study-divider').onkeydown = e => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
    e.preventDefault();
    ratio =
      e.key === 'Home'
        ? 25
        : e.key === 'End'
          ? 75
          : Math.min(
              75,
              Math.max(25, ratio + (e.key === 'ArrowRight' ? 1 : -1) * (swapped ? -1 : 1) * 2)
            );
    layout();
  };
  $('study-divider').onpointerdown = e => {
    if (e.button !== 0) return;
    e.preventDefault();
    const handle = e.currentTarget;
    handle.setPointerCapture(e.pointerId);
    $('study-split').classList.add('resizing');
    const move = event => {
      const box = $('study-split').getBoundingClientRect();
      let percent = ((event.clientX - box.left) / box.width) * 100;
      if (swapped) percent = 100 - percent;
      ratio = Math.round(Math.max(25, Math.min(75, percent)));
      layout();
    };
    const end = () => {
      handle.removeEventListener('pointermove', move);
      handle.removeEventListener('pointerup', end);
      handle.removeEventListener('pointercancel', end);
      $('study-split').classList.remove('resizing');
    };
    handle.addEventListener('pointermove', move);
    handle.addEventListener('pointerup', end, { once: true });
    handle.addEventListener('pointercancel', end, { once: true });
  };

  function snapshot() {
    return {
      schema: 'mate-notes',
      version: 1,
      pages: copy(pages),
      layout: { ratio, swapped, height: Number($('study-height').value) },
    };
  }
  $('notes-save').onclick = () => {
    save(
      new Blob([JSON.stringify(snapshot(), null, 2)], { type: 'application/json' }),
      'I_miei_appunti.json'
    );
    changed = false;
    status('Appunti scaricati. “Apri appunti” ripristina testo, scrittura e formule.');
  };
  $('notes-load').onclick = () => $('notes-file').click();
  function validate(doc) {
    const number = (n, max) => Number.isFinite(n) && n >= 0 && n <= max;
    if (
      doc.schema !== 'mate-notes' ||
      doc.version !== 1 ||
      !Array.isArray(doc.pages) ||
      !doc.pages.length ||
      doc.pages.length > 100
    )
      throw Error('Formato degli appunti non riconosciuto.');
    let count = 0;
    for (const p of doc.pages) {
      if (
        typeof p.text !== 'string' ||
        p.text.length > 100000 ||
        !Array.isArray(p.strokes) ||
        !Array.isArray(p.formulas) ||
        p.formulas.length > 200
      )
        throw Error('Pagina non valida.');
      for (const s of p.strokes) {
        if (
          !/^#[a-f0-9]{6}$/i.test(s.color) ||
          !number(s.width, 12) ||
          !Array.isArray(s.points) ||
          !s.points.length
        )
          throw Error('Tratto non valido.');
        for (const point of s.points) {
          if (!number(point.x, W) || !number(point.y, H) || !number(point.p, 1))
            throw Error('Coordinate non valide.');
          if (++count > 500000) throw Error('Troppi tratti in questo file.');
        }
      }
      for (const f of p.formulas) {
        if (
          typeof f.latex !== 'string' ||
          f.latex.length > 10000 ||
          !number(f.x, W) ||
          !number(f.y, H) ||
          !number(f.size, 72) ||
          f.size < 16
        )
          throw Error('Formula non valida.');
        formulaHTML(f.latex);
      }
    }
    return doc.pages.map(p => ({
      text: p.text,
      strokes: p.strokes.map(s => ({
        color: s.color,
        width: s.width,
        points: s.points.map(q => ({ x: q.x, y: q.y, p: q.p })),
      })),
      formulas: p.formulas.map(f => ({ latex: f.latex, x: f.x, y: f.y, size: f.size })),
    }));
  }
  $('notes-file').onchange = async e => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    try {
      if (file.size > 25 * 1024 * 1024) throw Error('Il file degli appunti è troppo grande.');
      const doc = JSON.parse(await file.text()),
        loaded = validate(doc);
      if (
        changed &&
        !confirm(MateI18n.t('Sostituire gli appunti non salvati? Annulla per salvarli prima.'))
      )
        return;
      pages = loaded;
      index = 0;
      undo = [];
      redo = [];
      changed = false;
      if (doc.layout) {
        ratio = Math.max(25, Math.min(75, Number(doc.layout.ratio) || 50));
        swapped = !!doc.layout.swapped;
        const height = Math.max(480, Math.min(1100, Number(doc.layout.height) || 760));
        $('study-height').value = height;
        $('study-split').style.setProperty('--study-height', height + 'px');
      }
      layout();
      renderPage();
      status('Appunti caricati: ' + file.name);
    } catch (err) {
      status('Non riesco ad aprire gli appunti: ' + err.message);
    }
  };
  $('notes-print').onclick = () => {
    const win = window.open('', '_blank');
    if (!win) {
      status('Consenti la finestra di stampa per esportare gli appunti in PDF.');
      return;
    }
    const doc = win.document;
    doc.open();
    doc.write(
      '<!doctype html><html lang="it"><head><meta charset="utf-8"><title>I miei appunti</title></head><body></body></html>'
    );
    doc.close();
    const style = doc.createElement('style');
    style.textContent =
      $('katex-style').textContent +
      '\n@page{size:A4;margin:0}body{margin:0;font-family:Arial}section{position:relative;width:210mm;height:297mm;overflow:hidden;break-after:page}.text{position:absolute;inset:13mm;font-size:6mm;line-height:1.6;white-space:pre-wrap;overflow-wrap:anywhere}.ink{position:absolute;width:100%;height:100%}.formula{position:absolute}.katex-display{margin:0}button{position:fixed;right:10px;top:10px;z-index:5}@media print{button{display:none}}';
    doc.head.append(style);
    for (const p of pages) {
      const sheet = doc.createElement('section'),
        text = doc.createElement('div');
      text.className = 'text';
      text.textContent = p.text;
      sheet.append(text);
      const canvas = document.createElement('canvas');
      canvas.width = W;
      canvas.height = H;
      for (const s of p.strokes) InkPad.draw(canvas.getContext('2d'), s);
      const image = doc.createElement('img');
      image.className = 'ink';
      image.src = canvas.toDataURL('image/png');
      sheet.append(image);
      for (const f of p.formulas) {
        const math = doc.createElement('div');
        math.className = 'formula';
        math.style.cssText = `left:${(f.x / W) * 210}mm;top:${(f.y / H) * 297}mm;font-size:${(f.size / W) * 210}mm`;
        math.innerHTML = formulaHTML(f.latex);
        sheet.append(math);
      }
      doc.body.append(sheet);
    }
    const print = doc.createElement('button');
    print.textContent = MateI18n.t('Stampa / Salva come PDF');
    print.onclick = () => win.print();
    doc.body.append(print);
    doc.fonts.ready.then(() => {
      if (!win.closed) win.print();
    });
  };

  // MathLive provides the editor, selection, placeholders and undo history.
// These small palettes are building blocks, never an enumeration of formulas.
const palettes = {
  basic: {
    label: 'Base',
    keys: [
      ['Frazione', '\\frac{#@}{#0}', '\\frac{a}{b}'],
      ['Potenza', '#@^{#0}', 'x^n'],
      ['Indice', '#@_{#0}', 'x_i'],
      ['Radice', '\\sqrt{#0}', '\\sqrt{x}'],
      ['Radice n-esima', '\\sqrt[#0]{#0}', '\\sqrt[n]{x}'],
      ['Parentesi', '\\left(#0\\right)', '(x)'],
      ['Valore assoluto', '\\left|#0\\right|', '|x|'],
      ['Più o meno', '\\pm', '\\pm'],
      ['Prodotto', '\\cdot', '\\cdot'],
      ['Uguale', '=', '='],
      ['Diverso', '\\ne', '\\ne'],
      ['Minore o uguale', '\\le', '\\le'],
      ['Maggiore o uguale', '\\ge', '\\ge'],
    ],
  },
  logic: {
    label: 'Logica',
    keys: [
      ['Per ogni', '\\forall', '\\forall'],
      ['Esiste', '\\exists', '\\exists'],
      ['Non esiste', '\\nexists', '\\nexists'],
      ['E', '\\land', '\\land'],
      ['Oppure', '\\lor', '\\lor'],
      ['Negazione', '\\neg', '\\neg'],
      ['Implica', '\\implies', '\\implies'],
      ['Equivale', '\\iff', '\\iff'],
    ],
  },
  sets: {
    label: 'Insiemi',
    keys: [
      ['Appartiene', '\\in', '\\in'],
      ['Non appartiene', '\\notin', '\\notin'],
      ['Sottoinsieme', '\\subseteq', '\\subseteq'],
      ['Unione', '\\cup', '\\cup'],
      ['Intersezione', '\\cap', '\\cap'],
      ['Differenza', '\\setminus', '\\setminus'],
      ['Insieme vuoto', '\\emptyset', '\\emptyset'],
      ['Reali', '\\mathbb{R}', '\\mathbb{R}'],
      ['Naturali', '\\mathbb{N}', '\\mathbb{N}'],
      ['Interi', '\\mathbb{Z}', '\\mathbb{Z}'],
      ['Insieme', '\\left\\{#0\\right\\}', '\\{x\\}'],
      ['Infinito', '\\infty', '\\infty'],
    ],
  },
  vectors: {
    label: 'Vettori',
    keys: [
      ['Vettore', '\\vec{#0}', '\\vec{v}'],
      ['Norma', '\\left\\|#0\\right\\|', '\\|v\\|'],
      ['Prodotto scalare', '\\langle #0,#0\\rangle', '\\langle u,v\\rangle'],
      ['Trasposta', '#@^{\\mathsf{T}}', 'v^{\\mathsf{T}}'],
      ['Angolo', '\\theta', '\\theta'],
      ['Coseno', '\\cos\\left(#0\\right)', '\\cos x'],
      ['Distanza', 'd\\left(#0,#0\\right)', 'd(x,y)'],
    ],
  },
  matrices: {
    label: 'Matrici',
    keys: [
      [
        'Matrice 2 × 2',
        '\\begin{pmatrix}#0&#0\\\\#0&#0\\end{pmatrix}',
        '\\begin{pmatrix}a&b\\\\c&d\\end{pmatrix}',
      ],
      [
        'Matrice 3 × 3',
        '\\begin{pmatrix}#0&#0&#0\\\\#0&#0&#0\\\\#0&#0&#0\\end{pmatrix}',
        'A_{3\\times3}',
      ],
      [
        'Determinante',
        '\\begin{vmatrix}#0&#0\\\\#0&#0\\end{vmatrix}',
        '\\begin{vmatrix}a&b\\\\c&d\\end{vmatrix}',
      ],
      [
        'Vettore colonna',
        '\\begin{pmatrix}#0\\\\#0\\\\#0\\end{pmatrix}',
        '\\begin{pmatrix}x\\\\y\\\\z\\end{pmatrix}',
      ],
      ['Determinante di A', '\\det\\left(#0\\right)', '\\det A'],
      ['Inversa', '#@^{-1}', 'A^{-1}'],
      ['Trasposta', '#@^{\\mathsf{T}}', 'A^{\\mathsf{T}}'],
    ],
  },
  functions: {
    label: 'Funzioni',
    keys: [
      ['Funzione', 'f\\left(#0\\right)', 'f(x)'],
      ['Composizione', '\\circ', 'f\\circ g'],
      ['Logaritmo', '\\ln\\left(#0\\right)', '\\ln x'],
      ['Logaritmo in base', '\\log_{#0}\\left(#0\\right)', '\\log_a x'],
      ['Esponenziale', 'e^{#0}', 'e^x'],
      ['Seno', '\\sin\\left(#0\\right)', '\\sin x'],
      ['Coseno', '\\cos\\left(#0\\right)', '\\cos x'],
      ['Tangente', '\\tan\\left(#0\\right)', '\\tan x'],
      [
        'Funzione a tratti',
        '\\begin{cases}#0&#0\\\\#0&#0\\end{cases}',
        '\\begin{cases}x&x\\ge0\\\\-x&x<0\\end{cases}',
      ],
    ],
  },
  limits: {
    label: 'Limiti',
    keys: [
      ['Limite', '\\lim_{#0\\to#0}#0', '\\lim_{x\\to a}'],
      ['Tende a', '\\to', '\\to'],
      ['Infinito', '\\infty', '\\infty'],
      ['Più infinito', '+\\infty', '+\\infty'],
      ['Meno infinito', '-\\infty', '-\\infty'],
      ['Supremo', '\\sup_{#0}#0', '\\sup'],
      ['Infimo', '\\inf_{#0}#0', '\\inf'],
      ['Massimo', '\\max\\left(#0\\right)', '\\max'],
      ['Minimo', '\\min\\left(#0\\right)', '\\min'],
      ['Successione', '#@_{n}', 'a_n'],
    ],
  },
  derivatives: {
    label: 'Derivate',
    keys: [
      ['Derivata prima', "#@'", "f'"],
      ['Derivata seconda', "#@''", "f''"],
      ['Derivata', '\\frac{d #0}{d #0}', '\\frac{dy}{dx}'],
      [
        'Derivata parziale',
        '\\frac{\\partial #0}{\\partial #0}',
        '\\frac{\\partial f}{\\partial x}',
      ],
      [
        'Parziale seconda',
        '\\frac{\\partial^2 #0}{\\partial #0\\partial #0}',
        '\\frac{\\partial^2 f}{\\partial x\\partial y}',
      ],
      ['Gradiente', '\\nabla', '\\nabla'],
      ['Differenziale', 'd #0', 'dx'],
      ['Incremento', '\\Delta', '\\Delta'],
      ['Fattoriale', '#@!', 'n!'],
      ['Somma', '\\sum_{#0}^{#0}#0', '\\sum_{k=0}^{n}'],
    ],
  },
  integrals: {
    label: 'Integrali',
    keys: [
      ['Integrale', '\\int #0\\,d #0', '\\int f(x)\\,dx'],
      ['Integrale definito', '\\int_{#0}^{#0}#0\\,d #0', '\\int_a^b f(x)\\,dx'],
      ['Integrale doppio', '\\iint_{#0}#0\\,d #0', '\\iint_D'],
      ['Valutazione agli estremi', '\\left[#0\\right]_{#0}^{#0}', '[F(x)]_a^b'],
      ['Somma', '\\sum_{#0}^{#0}#0', '\\sum_{i=1}^{n}'],
      ['Produttoria', '\\prod_{#0}^{#0}#0', '\\prod_{i=1}^{n}'],
    ],
  },
  greek: {
    label: 'Lettere greche',
    keys: [
      'alpha',
      'beta',
      'gamma',
      'delta',
      'epsilon',
      'theta',
      'lambda',
      'mu',
      'pi',
      'rho',
      'sigma',
      'phi',
      'omega',
    ].map(s => [s, '\\' + s, '\\' + s]),
  },
};
const moduleGroups = {
  m01: ['functions', 'vectors'],
  m02: ['logic'],
  m03: ['sets'],
  m04: ['sets', 'limits'],
  m05: ['limits'],
  m06: ['vectors'],
  m07: ['vectors'],
  m08: ['sets', 'limits'],
  m09: ['matrices', 'vectors'],
  m10: ['functions'],
  m11: ['limits', 'functions'],
  m12: ['limits', 'functions'],
  m13: ['derivatives', 'functions'],
  m14: ['derivatives', 'limits'],
  m15: ['derivatives'],
  m16: ['derivatives', 'vectors'],
  m17: ['derivatives', 'matrices'],
  m18: ['integrals'],
  m19: ['integrals'],
  m20: ['integrals', 'functions'],
};
const mf = $('formula-mathfield'),
  dialog = $('formula-dialog');
MathfieldElement.locale = MateI18n.language;
document.addEventListener('mate:language', () => {
  MathfieldElement.locale = MateI18n.language;
});
let group = 'basic',
  composedLatex = '',
  draggedLatex = '',
  ghost = null;
const moduleData = JSON.parse($('formula-modules').textContent);
$('formula-modules').remove();
for (const m of moduleData) {
  const option = document.createElement('option');
  option.value = m.id;
  option.textContent = m.id.slice(1) + ' · ' + m.title;
  $('formula-module').append(option);
}
function renderSymbols() {
  $('formula-symbols').replaceChildren();
  for (const [name, insert, latex] of palettes[group].keys) {
    const b = document.createElement('button');
    b.type = 'button';
    b.title = name;
    b.dataset.symbol = name;
    const icon = document.createElement('span');
    icon.className = 'formula-symbol-picture';
    icon.innerHTML = katex.renderToString(latex, { throwOnError: true, trust: false });
    const label = document.createElement('span');
    label.className = 'formula-symbol-label';
    label.textContent = name;
    b.append(icon, label);
    // Preserve the MathLive selection when choosing a symbol with the pointer.
    b.onpointerdown = e => e.preventDefault();
    b.onclick = () => {
      mf.focus();
      mf.insert(insert, { focus: true });
      syncEditor();
    };
    $('formula-symbols').append(b);
  }
  for (const b of $('formula-groups').children)
    b.setAttribute('aria-pressed', String(b.dataset.group === group));
}
function renderGroups() {
  const id = $('formula-module').value,
    available =
      id === 'all' ? Object.keys(palettes) : ['basic', ...(moduleGroups[id] || []), 'greek'];
  if (!available.includes(group)) group = available[1] || 'basic';
  $('formula-groups').replaceChildren();
  for (const key of available) {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.group = key;
    b.textContent = palettes[key].label;
    b.onclick = () => {
      group = key;
      renderSymbols();
    };
    $('formula-groups').append(b);
  }
  renderSymbols();
}
$('formula-module').onchange = () => {
  group = moduleGroups[$('formula-module').value]?.[0] || 'basic';
  renderGroups();
};
renderGroups();
function preview() {
  const latex = $('formula-latex').value.trim(),
    target = $('formula-preview');
  composedLatex = '';
  target.replaceChildren();
  $('formula-insert').disabled = true;
  target.setAttribute('aria-disabled', 'true');
  target.draggable = false;
  if (!latex) {
    target.textContent = 'La tua formula apparirà qui';
    $('formula-status').textContent = 'Scegli un simbolo o inizia a scrivere nell’editor.';
    return;
  }
  try {
    if (latex.length > 10000) throw Error('Formula troppo lunga.');
    const unfinished = /\\(?:placeholder|prompt)\b/.test(latex);
    target.innerHTML = formulaHTML(
      latex.replace(/\\placeholder(?:\[[^\]]*\])?\{[^}]*\}/g, '\\square')
    );
    if (unfinished) {
      $('formula-status').textContent = 'Riempi tutti i riquadri prima di inserire la formula.';
      return;
    }
    composedLatex = latex;
    target.draggable = true;
    target.setAttribute('aria-disabled', 'false');
    $('formula-insert').disabled = false;
    $('formula-status').textContent =
      'Trascina questa anteprima sul foglio, oppure premi “Inserisci negli appunti”.';
  } catch {
    $('formula-status').textContent =
      'Controlla la formula: il codice non è ancora pronto per l’inserimento.';
    target.textContent = 'Formula da completare o correggere';
  }
}
function syncEditor() {
  $('formula-latex').value = mf.value;
  preview();
}
mf.addEventListener('input', syncEditor);
$('formula-latex').oninput = () => {
  mf.value = $('formula-latex').value;
  preview();
};
mf.smartFence = true;
// The library's own mathematical keyboard includes additional symbols.
window.mathVirtualKeyboard.layouts = ['numeric', 'symbols', 'alphabetic', 'greek'];
$('formula-keyboard').onclick = () => {
  mf.focus();
  window.mathVirtualKeyboard.visible
    ? window.mathVirtualKeyboard.hide()
    : window.mathVirtualKeyboard.show();
};
$('formula-clear').onclick = () => {
  mf.value = '';
  syncEditor();
  mf.focus();
};
$('formula-editor-undo').onclick = () => {
  mf.executeCommand('undo');
  syncEditor();
};
$('formula-editor-redo').onclick = () => {
  mf.executeCommand('redo');
  syncEditor();
};
function placeComposer() {
  if (window.MateGeowiType) {
    window.MateGeowiType.place();
    return;
  }
  const rect = $('pdf-pane').getBoundingClientRect(),
    width = Math.min(460, innerWidth - 24);
  dialog.style.width = width + 'px';
  dialog.style.left =
    Math.max(12, Math.min(innerWidth - width - 12, rect.left + (rect.width - width) / 2)) + 'px';
  dialog.style.top = Math.max(12, Math.min(100, innerHeight - 360)) + 'px';
}
function openFormula(i = null) {
  editing = i === null ? null : page().formulas[i];
  mf.value = editing?.latex || '';
  syncEditor();
  $('formula-insert').textContent = editing ? 'Aggiorna negli appunti' : 'Inserisci negli appunti';
  if (!dialog.open) dialog.show();
  window.MateGeowiType?.open(!!editing);
  placeComposer();
  $('formula-add').setAttribute('aria-expanded', 'true');
  requestAnimationFrame(() => {
    if (!window.MateGeowiType || $('formula-alternative').open) mf.focus();
    else $('formula-geowitype').focus();
  });
}
function closeFormula() {
  const wasOpen = dialog.open;
  if (wasOpen) dialog.close();
  window.mathVirtualKeyboard.hide();
  $('formula-add').setAttribute('aria-expanded', 'false');
  cancelDrag();
  editing = null;
  if (wasOpen && $('formula-add').getClientRects().length)
    $('formula-add').focus({ preventScroll: true });
}
$('formula-add').onclick = () => openFormula();
$('formula-close').onclick = closeFormula;
dialog.addEventListener(
  'keydown',
  e => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      closeFormula();
    }
  },
  true
);
new MutationObserver(() => {
  if ($('pdf-study').hidden) closeFormula();
}).observe($('pdf-study'), { attributes: true, attributeFilter: ['hidden'] });
window.addEventListener('resize', () => {
  if (dialog.open) placeComposer();
});
// Non-modal and movable: the sheet remains usable while composing a formula.
$('formula-heading').onpointerdown = e => {
  if (e.button !== 0 || e.target.closest('button')) return;
  e.preventDefault();
  const heading = e.currentTarget,
    rect = dialog.getBoundingClientRect(),
    start = { x: e.clientX, y: e.clientY };
  heading.setPointerCapture(e.pointerId);
  const move = q => {
    dialog.style.left =
      Math.max(0, Math.min(innerWidth - rect.width, rect.left + q.clientX - start.x)) + 'px';
    dialog.style.top =
      Math.max(0, Math.min(innerHeight - 60, rect.top + q.clientY - start.y)) + 'px';
  };
  const end = () => {
    heading.removeEventListener('pointermove', move);
    heading.removeEventListener('pointerup', end);
    heading.removeEventListener('pointercancel', end);
  };
  heading.addEventListener('pointermove', move);
  heading.addEventListener('pointerup', end, { once: true });
  heading.addEventListener('pointercancel', end, { once: true });
};
function insertFormula(latex = composedLatex, position = null) {
  if (!latex) return;
  if (page().formulas.length >= 200 && !page().formulas.includes(editing)) {
    $('formula-status').textContent =
      'Questo foglio contiene già 200 formule. Aggiungi una pagina.';
    return;
  }
  checkpoint();
  let formula = page().formulas.includes(editing) ? editing : null;
  if (formula) formula.latex = latex;
  else {
    formula = { latex, x: 80, y: Math.min(H - 180, 140 + page().formulas.length * 110), size: 32 };
    page().formulas.push(formula);
  }
  if (position) {
    formula.x = position.x;
    formula.y = position.y;
  }
  renderFormulas();
  const card = $('notes-formulas').children[page().formulas.indexOf(formula)];
  formula.x = Math.max(0, Math.min(W - card.offsetWidth, formula.x));
  formula.y = Math.max(0, Math.min(H - card.offsetHeight, formula.y));
  card.style.left = formula.x + 'px';
  card.style.top = formula.y + 'px';
  mark();
  setMode('move');
  closeFormula();
  status(
    'Formula inserita. Trascinala dove vuoi; ✎ la modifica e A+ / A− ne cambiano la dimensione.'
  );
}
$('formula-insert').onclick = () => insertFormula();
// The preview is a readable group; the Insert button provides keyboard activation.
$('formula-copy').onclick = async () => {
  const latex = $('formula-latex').value.trim();
  if (!latex) return;
  try {
    await navigator.clipboard.writeText(latex);
    $('formula-status').textContent = 'Codice LaTeX copiato.';
  } catch {
    $('formula-latex').focus();
    $('formula-latex').select();
    const ok = document.execCommand('copy');
    $('formula-status').textContent = ok
      ? 'Codice LaTeX copiato.'
      : 'Seleziona il codice e premi Ctrl+C per copiarlo.';
  }
};
const sheet = $('notes-sheet'),
  target = $('formula-preview');
function dropPoint(x, y) {
  const rect = sheet.getBoundingClientRect();
  if (
    x < rect.left ||
    x > rect.right ||
    y < rect.top ||
    y > rect.bottom ||
    !document.elementFromPoint(x, y)?.closest('#notes-sheet')
  )
    return null;
  return { x: (x - rect.left) / scale, y: (y - rect.top) / scale };
}
function cancelDrag() {
  draggedLatex = '';
  sheet.classList.remove('formula-drop-target');
  ghost?.remove();
  ghost = null;
}
target.ondragstart = e => {
  if (!composedLatex) {
    e.preventDefault();
    return;
  }
  draggedLatex = composedLatex;
  e.dataTransfer.effectAllowed = 'copy';
  e.dataTransfer.setData('application/x-mate-formula', composedLatex);
  e.dataTransfer.setData('text/plain', composedLatex);
};
target.ondragend = cancelDrag;
sheet.addEventListener('dragover', e => {
  if (!draggedLatex) return;
  e.preventDefault();
  e.dataTransfer.dropEffect = 'copy';
  sheet.classList.add('formula-drop-target');
});
sheet.addEventListener('dragleave', e => {
  if (!sheet.contains(e.relatedTarget)) sheet.classList.remove('formula-drop-target');
});
sheet.addEventListener('drop', e => {
  if (!draggedLatex) return;
  e.preventDefault();
  const latex = draggedLatex,
    point = dropPoint(e.clientX, e.clientY);
  cancelDrag();
  if (point) insertFormula(latex, point);
});
// Native HTML drag is unreliable on touch and pen: use Pointer Events there.
target.onpointerdown = e => {
  if (e.pointerType === 'mouse' || !composedLatex) return;
  e.preventDefault();
  const latex = composedLatex;
  target.setPointerCapture(e.pointerId);
  draggedLatex = latex;
  ghost = target.cloneNode(true);
  ghost.removeAttribute('id');
  ghost.className = 'formula-drag-ghost';
  ghost.setAttribute('aria-hidden', 'true');
  document.body.append(ghost);
  const move = q => {
    ghost.style.left = q.clientX + 10 + 'px';
    ghost.style.top = q.clientY + 10 + 'px';
    sheet.classList.toggle('formula-drop-target', !!dropPoint(q.clientX, q.clientY));
  };
  move(e);
  const cleanup = () => {
    target.removeEventListener('pointermove', move);
    target.removeEventListener('pointerup', end);
    target.removeEventListener('pointercancel', abort);
  };
  const end = q => {
    const point = dropPoint(q.clientX, q.clientY);
    cleanup();
    cancelDrag();
    if (point) insertFormula(latex, point);
  };
  const abort = () => {
    cleanup();
    cancelDrag();
  };
  target.addEventListener('pointermove', move);
  target.addEventListener('pointerup', end, { once: true });
  target.addEventListener('pointercancel', abort, { once: true });
};

  window.addEventListener('beforeunload', e => {
    if (changed) {
      e.preventDefault();
      e.returnValue = '';
    }
  });
  function discard() {
    return (
      !changed ||
      confirm(
        MateI18n.t('Ci sono appunti non salvati. Vuoi azzerarli? Annulla per salvarli prima.')
      )
    );
  }
  function reset() {
    closeFormula();
    pages = [blank()];
    index = 0;
    undo = [];
    redo = [];
    changed = false;
    renderPage();
    status('Nuovo quaderno di appunti.');
  }
  setMode('text');
  layout();
  renderPage();
  document.addEventListener('DOMContentLoaded', () => {
    if (location.hash === '#studio') MateReader.show();
  });
  return { fit, discard, reset, snapshot };
})();
