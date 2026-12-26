/* Integration of Mozilla PDF.js 6.3.289, Apache-2.0. */
const MateReader = (() => {
  const resources = JSON.parse(document.getElementById('pdf-reader-data').textContent);
  document.getElementById('pdf-reader-data').remove();
  const urls = new Map();
  let frame,
    ready,
    fileName = '',
    loading = false;
  const el = id => document.getElementById(id);
  const text = path =>
    new TextDecoder().decode(Uint8Array.from(atob(resources[path]), c => c.charCodeAt(0)));
  const binary = path => Uint8Array.from(atob(resources[path]), c => c.charCodeAt(0));
  function url(path) {
    if (!urls.has(path)) {
      const type = path.endsWith('.mjs')
        ? 'text/javascript'
        : path.endsWith('.svg')
          ? 'image/svg+xml'
          : 'application/octet-stream';
      urls.set(path, URL.createObjectURL(new Blob([binary(path)], { type })));
    }
    return urls.get(path);
  }
  function show() {
    el('screen').hidden = true;
    el('pdf-study').hidden = false;
    document.querySelectorAll('[data-step]').forEach(b => {
      b.classList.remove('active');
      b.setAttribute('aria-current', 'false');
    });
    el('pdf-reader-open').classList.add('active');
    el('pdf-reader-open').setAttribute('aria-current', 'page');
    el('main').focus({ preventScroll: true });
    document.dispatchEvent(new CustomEvent('mate:reader-show'));
  }
  function hide() {
    el('screen').hidden = false;
    el('pdf-study').hidden = true;
    el('pdf-reader-open').classList.remove('active');
    el('pdf-reader-open').setAttribute('aria-current', 'false');
  }
  function dirty() {
    return !!frame?.contentWindow.PDFViewerApplication?._annotationStorageModified;
  }
  function discard() {
    return (
      !dirty() ||
      window.confirm(
        MateI18n.t(
          'Ci sono annotazioni non salvate. Vuoi chiudere questo PDF e perderle? Per conservarle, annulla e scegli “Salva il PDF modificato”.'
        )
      )
    );
  }
  async function createViewer() {
    if (ready) return ready;
    frame = document.createElement('iframe');
    frame.id = 'pdf-study-frame';
    frame.title = 'Quaderno PDF: lettura e annotazioni';
    el('pdf-frame-host').append(frame);
    let css = text('web/viewer.css').replace(
      /url\((['"]?)(images\/[^)'"\s]+)\1\)/g,
      (_, q, p) => `url("${url('web/' + p)}")`
    );
    css +=
      '\n:root{--toolbar-bg-color:#edf3ec;--toolbar-border-color:#bacbbd;} #openFile,#secondaryOpenFile{display:none!important}';
    let html = text('web/viewer.html')
      .replace(/<meta\s+http-equiv="Content-Security-Policy"[\s\S]*?\/>/, '')
      .replace(/<script[\s\S]*?<\/script>/g, '')
      .replace('initial-scale=1, maximum-scale=1', 'initial-scale=1')
      .replace('id="outerContainer"', 'id="outerContainer" role="main"')
      .replace(
        '<title>PDF.js viewer</title>',
        '<title>Il tuo quaderno · Matematica su misura</title>'
      )
      .replace('href="locale/locale.json"', 'href="https://pdfjs.invalid/web/locale/locale.json"')
      .replace('<link rel="stylesheet" href="viewer.css" />', `<style>${css}</style>`);
    // Internal resource names are intercepted before any network request.
    const assetURLs = Object.fromEntries(
      Object.keys(resources).map(p => ['https://pdfjs.invalid/' + p, url(p)])
    );
    let viewer = text('web/viewer.mjs');
    viewer = `const localStorage = {getItem(){return null},setItem(){},removeItem(){}};\n` + viewer;
    viewer = viewer.replace(
      'window.PDFViewerApplicationOptions = AppOptions;',
      `window.PDFViewerApplicationOptions = AppOptions;
      AppOptions.setAll({defaultUrl:'',disablePreferences:true,disableHistory:true,enableScripting:false,
        enableML:false,enableAltTextModelDownload:false,enableGuessAltText:false,enableMerge:false,enableSplitMerge:false,localeProperties:{lang:${JSON.stringify(MateI18n.language === 'en' ? 'en-US' : 'it')}},
        useWorkerFetch:false,cMapUrl:'https://pdfjs.invalid/web/cmaps/',standardFontDataUrl:'https://pdfjs.invalid/web/standard_fonts/',
        wasmUrl:'https://pdfjs.invalid/web/wasm/',iccUrl:'https://pdfjs.invalid/web/iccs/',workerSrc:${JSON.stringify(url('build/pdf.worker.mjs'))}});`
    );
    // Keep the existing viewer and annotation storage while replacing only its Fluent locale.
    viewer += `\nwindow.setReaderLanguage=async lang=>{
      const app=window.PDFViewerApplication;await app.initializedPromise;
      const current=app.l10n;await current.destroy();
      const next=new genericl10n_GenericL10n(lang);
      for(const method of ['getLanguage','getDirection','get','translate','translateOnce','destroy','pause','resume'])current[method]=next[method].bind(next);
      document.documentElement.lang=lang;await current.translate(document.documentElement);
      document.title=lang.startsWith('en')?'Your workbook · Matematica su misura':'Il tuo quaderno · Matematica su misura';
      document.getElementById('outerContainer').setAttribute('aria-label',lang.startsWith('en')?'PDF reading and annotations':'Lettura e annotazioni del PDF');
      const pageInput=document.getElementById('pageNumber');pageInput.setAttribute('aria-label',pageInput.title||(lang.startsWith('en')?'Page number':'Numero di pagina'));
    };`;
    const viewerURL = URL.createObjectURL(new Blob([viewer], { type: 'text/javascript' }));
    urls.set('integrated-viewer', viewerURL);
    // Annotation icons also need local URLs, as image elements do not use fetch.
    let engine = text('build/pdf.mjs')
      .replace(
        'image.src = this.imageResourcesPath + "annotation-" + this.data.name.toLowerCase() + ".svg";',
        'image.src = window.readerAssets["https://pdfjs.invalid/web/images/annotation-" + this.data.name.toLowerCase() + ".svg"];'
      )
      .replace(
        'trigger.src = `${this.imageResourcesPath}annotation-${/paperclip/i.test(data.name) ? "paperclip" : "pushpin"}.svg`;',
        'trigger.src = window.readerAssets[`https://pdfjs.invalid/web/images/annotation-${/paperclip/i.test(data.name) ? "paperclip" : "pushpin"}.svg`];'
      )
      .replace(
        'new FontFace(loadedName, src, style)',
        'new FontFace(loadedName, src.replace(/https:\\/\\/pdfjs\\.invalid\\/[^)\\s"\u0027]+/g, p => window.readerAssets[p] || p), style)'
      );
    const engineURL = URL.createObjectURL(new Blob([engine], { type: 'text/javascript' }));
    urls.set('integrated-engine', engineURL);
    const boot = `window.readerAssets=${JSON.stringify(assetURLs)};
      const nativeFetch=window.fetch.bind(window);
      window.fetch=(input,init)=>{const key=typeof input==='string'?input:input.url||String(input);return nativeFetch(window.readerAssets[key]||input,init)};
      window.readerReady=(async()=>{await import(${JSON.stringify(engineURL)});await import(${JSON.stringify(viewerURL)});await window.PDFViewerApplication.initializedPromise;})();`;
    html = html.replace('</body>', '<script>' + boot + '</scr' + 'ipt></body>');
    ready = new Promise((resolve, reject) => {
      const timer = setTimeout(
        () => reject(new Error('Tempo di avvio del lettore scaduto.')),
        30000
      );
      frame.onload = async () => {
        try {
          await frame.contentWindow.readerReady;
          await frame.contentWindow.setReaderLanguage(MateI18n.language === 'en' ? 'en-US' : 'it');
          clearTimeout(timer);
          resolve(frame.contentWindow.PDFViewerApplication);
        } catch (e) {
          clearTimeout(timer);
          reject(e);
        }
      };
      frame.srcdoc = html;
    });
    return ready;
  }
  async function open(data, name, pageNumber = 1) {
    if (loading || !discard()) return false;
    loading = true;
    show();
    el('pdf-upload').disabled = true;
    el('pdf-save').disabled = true;
    el('pdf-close').disabled = true;
    el('pdf-status').textContent = 'Apro il PDF…';
    try {
      const app = await createViewer();
      app.pdfDocument?.annotationStorage.resetModified();
      // PDF.js transfers this copy to its worker; the generated download stays intact.
      await app.open({ data: new Uint8Array(data).slice(), filename: name });
      await app.pdfViewer.firstPagePromise;
      app.pdfViewer.currentPageNumber = Math.max(1, Math.min(pageNumber, app.pdfDocument.numPages));
      fileName = name;
      app.setTitleUsingUrl(name, name);
      el('pdf-status').textContent =
        `${name} · ${app.pdfDocument.numPages} pagine. Usa gli strumenti sopra le pagine per annotare.`;
      el('pdf-save').disabled = false;
      el('pdf-close').disabled = false;
      return true;
    } catch (e) {
      console.error('Lettore PDF:', e);
      el('pdf-status').textContent =
        'Non riesco ad aprire questo PDF. Controlla che sia un PDF valido e riprova.';
      await reset();
      return false;
    } finally {
      loading = false;
      el('pdf-upload').disabled = false;
    }
  }
  async function reset() {
    if (frame) {
      try {
        const app = frame.contentWindow.PDFViewerApplication;
        app?.pdfDocument?.annotationStorage.resetModified();
        await app?.close();
      } catch {}
      frame.remove();
    }
    frame = null;
    ready = null;
    fileName = '';
    for (const value of urls.values()) URL.revokeObjectURL(value);
    urls.clear();
    el('pdf-save').disabled = true;
    el('pdf-close').disabled = true;
  }
  el('pdf-reader-open').onclick = show;
  el('pdf-upload').onclick = async () => {
    if (loading) return;
    if ('showOpenFilePicker' in window) {
      try {
        const [handle] = await window.showOpenFilePicker({
          id: 'mate-quaderno',
          startIn: 'downloads',
          multiple: false,
          types: [
            { description: MateI18n.t('Quaderno PDF'), accept: { 'application/pdf': ['.pdf'] } },
          ],
        });
        const file = await handle.getFile();
        await open(await file.arrayBuffer(), file.name);
        return;
      } catch (e) {
        if (e.name === 'AbortError') return;
      }
    }
    el('pdf-file').click();
  };
  el('pdf-file').onchange = async event => {
    const file = event.target.files[0];
    event.target.value = '';
    if (!file) return;
    if (!/\.pdf$/i.test(file.name) && file.type !== 'application/pdf') {
      el('pdf-status').textContent = 'Seleziona un file PDF.';
      return;
    }
    try {
      await open(await file.arrayBuffer(), file.name);
    } catch {
      el('pdf-status').textContent = 'Non riesco a leggere questo file. Riprova.';
    }
  };
  el('pdf-save').onclick = async () => {
    el('pdf-save').disabled = true;
    try {
      const app = await ready;
      app.pdfViewer._layerProperties.annotationEditorUIManager?.endCurrentEditing();
      const data = await app.pdfDocument.saveDocument();
      save(
        new Blob([data], { type: 'application/pdf' }),
        fileName.replace(/\.pdf$/i, '') + '_annotato.pdf'
      );
      app.pdfDocument.annotationStorage.resetModified();
      el('pdf-status').textContent =
        'Copia annotata scaricata. Puoi caricarla di nuovo per continuare.';
    } catch {
      el('pdf-status').textContent =
        'Non riesco a salvare le annotazioni. Riprova prima di chiudere.';
    } finally {
      el('pdf-save').disabled = !frame;
    }
  };
  el('pdf-close').onclick = async () => {
    if (discard()) {
      await reset();
      el('pdf-status').textContent = 'Seleziona un PDF: il lettore mostrerà solo quel documento.';
    }
  };
  window.addEventListener('beforeunload', event => {
    if (dirty()) {
      event.preventDefault();
      event.returnValue = '';
    }
  });
  let localeChange = Promise.resolve();
  document.addEventListener('mate:language', () => {
    const activeFrame = frame,
      language = MateI18n.language === 'en' ? 'en-US' : 'it';
    if (!activeFrame) return;
    localeChange = localeChange
      .then(async () => {
        await ready;
        if (frame === activeFrame) await activeFrame.contentWindow.setReaderLanguage(language);
      })
      .catch(error => console.error('PDF locale:', error));
  });
  return { show, hide, open, reset, discard };
})();
