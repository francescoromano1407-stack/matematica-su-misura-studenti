/* Export controls only. Document work is delegated to MateDocuments/MateExport. */
const MateWorkbookControls = Object.freeze({
  create(context) {
    'use strict';
    const {
      $,
      BOOK,
      MateExport,
      MateProgress,
      MateI18n,
      MateLearning,
      download,
      library,
      compare,
      analyze,
      documentOptions,
      mediaFor,
      save,
      toast,
    } = context;

    function savePdf(data, name) {
      save(new Blob([MateExport.bytes(data)], { type: 'application/pdf' }), name);
    }

    function saveTex(text, name) {
      save(new Blob([text], { type: 'text/plain;charset=utf-8' }), name);
    }

    function bindCompleteEditions() {
      $('#original-download').onclick = () => {
        if (MateProgress.unlocked().length !== 20) return;
        savePdf(
          MateI18n.language === 'en' ? BOOK.editions.en.base.pdf : BOOK.original,
          'Base_Mathematics_Economics_1_' + MateI18n.language + '.pdf'
        );
      };
      $('#english-master-a-download').onclick = () => {
        if (MateProgress.unlocked().length !== 20) return;
        savePdf(BOOK.editions.en.masterA.pdf, 'Master_A_From_rule_to_application.pdf');
      };
      $('#english-master-a-tex').onclick = () => {
        if (MateProgress.unlocked().length !== 20) return;
        saveTex(BOOK.editions.en.masterA.latex, 'Master_A_From_rule_to_application.tex');
      };
      $('#english-master-download').onclick = () => {
        if (MateProgress.unlocked().length !== 20) return;
        savePdf(BOOK.editions.en.masterB.pdf, 'Master_B_From_cases_to_the_rule.pdf');
      };
      $('#english-master-tex').onclick = () => {
        if (MateProgress.unlocked().length !== 20) return;
        saveTex(BOOK.editions.en.masterB.latex, 'Master_B_From_cases_to_the_rule.tex');
      };
    }

    function bind() {
      if (!$('#pdf-download')) return;
      $('#pdf-read-generated').onclick = () => download(false, true);
      $('#pdf-download').onclick = () => download(false);
      $('#zip-download').onclick = () => download(true);
      $('#include-source').onchange = event => {
        context.exportOptions.source = event.target.checked;
      };
      $('#embed-videos').onchange = event => {
        context.exportOptions.embedVideos = event.target.checked;
      };
      $('#library').onclick = () => library(context.current);
      $('#compare').onclick = compare;
      $('#tex-download').onclick = () => {
        try {
          saveTex(
            MateExport.composeTex(BOOK, analyze(), {
              ...documentOptions(),
              media: mediaFor(analyze()),
              reviews: MateLearning.allReviews(),
            }),
            'Il_mio_quaderno.tex'
          );
        } catch (error) {
          toast(error.message);
        }
      };
      bindCompleteEditions();
      $('#plan-download').onclick = () =>
        save(
          new Blob(
            [
              JSON.stringify(
                {
                  schema: 3,
                  preferences: context.state,
                  plan: analyze(),
                  videoLinks: context.mediaLinks,
                  excludedVideos: [...context.mutedVideos],
                },
                null,
                2
              ),
            ],
            { type: 'application/json' }
          ),
          'le_mie_scelte.json'
        );
    }
    return Object.freeze({ bind });
  },
});
