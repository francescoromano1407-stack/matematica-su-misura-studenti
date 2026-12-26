/* Bind the current view; state is read live after import and reset. */
const MateCourseControls = Object.freeze({
  create(context) {
    'use strict';
    const {
      $,
      $$,
      initial,
      render,
      preserveRender,
      toast,
      save,
      analyze,
      moduleById,
      openMaterial,
      play,
      downloadVideo,
      library,
      MateProgress,
      MateLearning,
      MateEngine,
      MateExport,
      MateI18n,
      allVideos,
    } = context;

    function bindImports() {
      if (!$('#choices-import')) return;
      $('#choices-import').onclick = () => $('#choices-file').click();
      $('#choices-file').onchange = async event => {
        const file = event.target.files[0];
        if (!file) return;
        try {
          if (file.size > 8 * 1024 * 1024) throw new Error('Copia troppo grande.');
          const raw = JSON.parse(await file.text());
          if (!raw || !raw.plan || !(raw.answers || raw.preferences)) {
            throw new Error('File delle scelte non valido.');
          }
          MateProgress.importChoices(raw);
          context.state = {
            ...initial(),
            ...MateProgress.profile.preferences,
            ...MateProgress.profile.selections,
          };
          render();
          toast('Scelte importate. Le precedenti versioni restano nello storico.');
        } catch (error) {
          toast(error.message);
        }
      };
    }

    function bindPreferences() {
      if ($('#general-preference'))
        $('#general-preference').onchange = event => {
          context.state.generalPreference =
            event.target.value === 'auto' ? null : event.target.value;
          preserveRender();
        };
      if ($('#study-goal'))
        $('#study-goal').onchange = event => {
          context.state.goal = event.target.value || null;
          MateProgress.savePreferences(context.state);
        };
      if ($('#familiarity-module'))
        $('#familiarity-module').onchange = event => {
          $('#familiarity').value = context.state.familiarity[event.target.value] || '';
        };
      if ($('#familiarity'))
        $('#familiarity').onchange = event => {
          const id = $('#familiarity-module').value;
          if (event.target.value) context.state.familiarity[id] = event.target.value;
          else delete context.state.familiarity[id];
          MateProgress.savePreferences(context.state);
        };
      if ($('#large-text'))
        $('#large-text').onchange = event => {
          context.state.presentation.largeText = event.target.checked;
          preserveRender();
        };
    }

    function bindModules() {
      $$('[data-follow-general]').forEach(
        button =>
          (button.onclick = () => {
            delete context.state.formats[button.dataset.followGeneral];
            preserveRender();
          })
      );
      $$('[data-preview-master]').forEach(button => {
        button.onclick = () => openMaterial('m01', button.dataset.previewMaster);
      });
      $$('[data-open-material]').forEach(
        button =>
          (button.onclick = () => {
            openMaterial(
              button.dataset.openMaterial,
              analyze().rows.find(row => row.id === button.dataset.openMaterial).variant
            );
          })
      );
      $$('[data-format]').forEach(
        select =>
          (select.onchange = () => {
            if (select.value === 'auto') delete context.state.formats[select.dataset.format];
            else context.state.formats[select.dataset.format] = select.value;
            preserveRender();
          })
      );
      $$('[data-decision]').forEach(
        button =>
          (button.onclick = () => {
            if (!MateProgress.isUnlocked(button.dataset.decision)) {
              MateLearning.open(button.dataset.decision);
              return;
            }
            context.state.decisions[button.dataset.decision] = button.dataset.value;
            preserveRender();
          })
      );
      $$('[data-answer]').forEach(
        button =>
          (button.onclick = () => {
            const id = button.dataset.answer;
            (context.state.answers[id] ||= {})[button.dataset.index] =
              button.dataset.value === 'unknown' ? 'unknown' : +button.dataset.value;
            if (button.dataset.value !== 'unknown') {
              MateProgress.optionalAnswer(
                moduleById(id).questions[+button.dataset.index],
                +button.dataset.value
              );
            }
            preserveRender();
          })
      );
      $$('[data-nextquiz]').forEach(
        button =>
          (button.onclick = () => {
            const id = button.dataset.nextquiz;
            context.quizIndex[id] =
              ((context.quizIndex[id] || 0) + 1) % moduleById(id).questions.length;
            preserveRender();
          })
      );
      $$('[data-read]').forEach(
        button =>
          (button.onclick = () => {
            context.current = button.dataset.read;
            const scrollTop = $('.contents').scrollTop;
            preserveRender();
            $('.contents').scrollTop = scrollTop;
          })
      );
      $$('[data-chooseformat]').forEach(
        button =>
          (button.onclick = () => {
            context.state.formats[button.dataset.chooseformat] = button.dataset.value;
            preserveRender();
          })
      );
      $$('[data-original]').forEach(
        button =>
          (button.onclick = () => {
            if (!MateProgress.isUnlocked(button.dataset.original)) return;
            const material = MateEngine.materialFor(
              context.BOOK,
              button.dataset.original,
              'base',
              MateI18n.language
            );
            save(
              new Blob([MateExport.bytes(material.pdf.base.data)], { type: 'application/pdf' }),
              `${button.dataset.original}_base_${MateI18n.language}.pdf`
            );
          })
      );
    }

    function bindMedia() {
      $$('[data-play]').forEach(button => (button.onclick = () => play(button.dataset.play)));
      $$('[data-video-download]').forEach(
        button => (button.onclick = () => downloadVideo(button.dataset.videoDownload))
      );
      $$('[data-video-check]').forEach(
        checkbox =>
          (checkbox.onchange = () => {
            const video = allVideos().find(item => String(item.id) === checkbox.dataset.videoCheck);
            if (checkbox.checked) context.mutedVideos.delete(video.id);
            else context.mutedVideos.add(video.id);
            preserveRender();
          })
      );
      $$('[data-manage]').forEach(
        button => (button.onclick = () => library(button.dataset.manage))
      );
    }

    function bind() {
      bindPreferences();
      bindModules();
      bindMedia();
    }
    return Object.freeze({ bindImports, bind });
  },
});
