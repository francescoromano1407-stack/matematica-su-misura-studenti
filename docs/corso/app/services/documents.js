/* Compose and export documents, or open one selected material in the reader.
 * Read mutable session values through context; do not own profile state. */
const MateDocuments = Object.freeze({
  create(context) {
    'use strict';
    const { MateEngine, MateProgress, MateI18n, MateExport, MateReader, MateLearning, JSZip } =
      context;
    const { $, toast, save, analyze, documentOptions, mediaFor } = context;

    async function savePackage(plan, media, result) {
      const pack = new JSZip();
      pack.file('Il_mio_quaderno.pdf', result.data);
      pack.file(
        'Il_mio_quaderno.tex',
        MateExport.composeTex(context.BOOK, plan, {
          ...documentOptions(),
          media,
          reviews: MateLearning.allReviews(),
        })
      );
      for (const video of media) {
        pack.file('video/' + video.name, MateExport.bytes(video.data), { compression: 'STORE' });
      }
      pack.file(
        'composizione.json',
        JSON.stringify(
          {
            schema: 3,
            plan,
            materials: result.materials,
            reviewReferences: result.reviewReferences,
            media: result.media.map(video => ({
              id: video.id,
              name: video.name,
              modules: video.modules,
              bytes: video.bytes,
            })),
            options: documentOptions(),
          },
          null,
          2
        )
      );
      pack.file(
        'LEGGIMI.txt',
        MateI18n.language === 'en'
          ? 'Extract the whole ZIP. Keep Il_mio_quaderno.pdf next to the video folder. MP4 files can also be opened separately. Materials use the selected language when that edition is available. The composition manifest records the actual language of every module. Original videos retain their source language. The LaTeX source and composition manifest are included. No answers were sent to external services.\n'
          : 'Estrai l’intero ZIP. Il_mio_quaderno.pdf e la cartella video devono restare affiancati.\nGli MP4 sono apribili singolarmente su Windows e Android. Alcuni lettori PDF non aprono i collegamenti locali o gli allegati.\nIl PDF combina moduli LaTeX: appunti originali e master A e B. Il sorgente del percorso è incluso.\nLe risposte non sono context.state inviate a servizi esterni.\n'
      );
      save(
        await pack.generateAsync({ type: 'blob', compression: 'STORE' }),
        'Il_mio_quaderno_con_video.zip'
      );
    }

    async function download(zip, read = false) {
      if (context.busy) return;
      context.busy = true;
      const buttons = [$('#pdf-download'), $('#zip-download'), $('#pdf-read-generated')];
      buttons.forEach(button => {
        button.disabled = true;
      });
      toast(zip ? 'Preparo il PDF e il pacchetto MP4…' : 'Compongo il tuo PDF…');
      try {
        // Let the browser draw the busy state before expensive local PDF work.
        await new Promise(resolve => setTimeout(resolve, 60));
        const plan = analyze();
        const media = mediaFor(plan);
        const result = await MateExport.compose(context.BOOK, plan, {
          ...documentOptions(),
          media,
          reviews: MateLearning.allReviews(),
        });
        if (read)
          await MateReader.open(result.data, 'Il_mio_quaderno_' + MateI18n.language + '.pdf');
        else if (zip) await savePackage(plan, media, result);
        else save(new Blob([result.data], { type: 'application/pdf' }), 'Il_mio_quaderno.pdf');
        toast(
          `${result.pages} pagine pronte${zip ? ` con ${media.length} MP4` : ''}. Download avviato.`
        );
      } catch (error) {
        console.error(error);
        toast(
          error.code === 'MATERIAL_UNREADABLE'
            ? error.message
            : 'Esportazione non riuscita. I progressi sono conservati. Riprova; se il problema continua, riapri una copia integra del sito.'
        );
      } finally {
        context.busy = false;
        buttons.forEach(button => {
          button.disabled = false;
        });
      }
    }

    async function openMaterial(id, variant, sectionId = null) {
      if (!MateProgress.isUnlocked(id)) return;
      try {
        const plan = MateEngine.analyze(context.BOOK.modules, {
          ...context.state,
          formats: { ...context.state.formats, [id]: variant },
          decisions: Object.fromEntries(
            context.BOOK.modules.map(module => [
              module.id,
              module.id === id ? 'include' : 'exclude',
            ])
          ),
          unlocked: MateProgress.unlocked(),
        });
        const result = await MateExport.compose(context.BOOK, plan, {
          media: [],
          language: MateI18n.language,
        });
        const page = sectionId
          ? result.destinations[id + ':' + variant + ':' + sectionId]?.page
          : 3;
        await MateReader.open(
          result.data,
          id + '_' + variant + '_' + MateI18n.language + '.pdf',
          page || 3
        );
      } catch (error) {
        toast(error.message);
      }
    }

    return Object.freeze({ download, openMaterial });
  },
});
