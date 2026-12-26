/* Canonical video URLs, playback and session-local library changes.
 * Document composition is in services/documents.js. */
const MateMedia = Object.freeze({
  create(context) {
    'use strict';
    const { MateProgress, MateExport, MateI18n } = context;
    const { $, $$, esc, modal, toast, save, render, allVideos, linksFor, moduleById } = context;

    function videoById(id) {
      return allVideos().find(video => String(video.id) === String(id));
    }

    function videoURL(video) {
      if (!context.videoUrls.has(video.id)) {
        const blob = new Blob([MateExport.bytes(video.data)], { type: 'video/mp4' });
        context.videoUrls.set(video.id, URL.createObjectURL(blob));
      }
      return context.videoUrls.get(video.id);
    }

    const player = $('#animation-player');
    const screen = $('#animation-video');
    const playlist = $('#animation-select');
    let currentVideo = null,
      opener = null;
    const label = (it, en) => (MateI18n.language === 'en' ? en : it);

    function availableVideos() {
      const module = $('#animation-module').value;
      const ids = new Set(
        context.BOOK.modules
          .filter(row => MateProgress.isUnlocked(row.id) && (module === 'all' || row.id === module))
          .flatMap(row => linksFor(row.id))
      );
      const videos = allVideos().filter(video => ids.has(video.id));
      // A PDF link may name another canonical video; keep that explicit choice.
      if (currentVideo && !videos.some(video => video.id === currentVideo.id))
        videos.push(currentVideo);
      return videos;
    }

    function refreshPlayer() {
      const selectedModule = $('#animation-module').value || 'all';
      $('#animation-module').innerHTML =
        `<option value="all">${label('Moduli sbloccati', 'Unlocked modules')}</option>` +
        context.BOOK.modules
          .filter(row => MateProgress.isUnlocked(row.id))
          .map(
            row =>
              `<option value="${row.id}">${Number(row.id.slice(1))} · ${esc(MateI18n.language === 'en' ? context.BOOK.editions.en.modules[row.id].A.title : row.title)}</option>`
          )
          .join('');
      if ([...$('#animation-module').options].some(option => option.value === selectedModule))
        $('#animation-module').value = selectedModule;
      playlist.innerHTML = availableVideos()
        .map(video => `<option value="${esc(video.id)}">${esc(video.title)}</option>`)
        .join('');
      if (currentVideo) playlist.value = String(currentVideo.id);
      for (const button of [$('#animation-previous'), $('#animation-next')])
        button.disabled = playlist.options.length < 2;
    }

    function play(id) {
      const video = videoById(id) || availableVideos()[0];
      if (!video) return;
      if (player.hidden) opener = document.activeElement;
      if (currentVideo?.id !== video.id || !screen.hasAttribute('src')) {
        screen.pause();
        screen.src = videoURL(video);
        screen.load();
      }
      currentVideo = video;
      player.hidden = false;
      player.classList.remove('minimized');
      $('#animation-minimize').setAttribute('aria-expanded', 'true');
      $('#animation-minimize').textContent = '−';
      $('#animation-title').textContent = video.title;
      $('#animation-title').toggleAttribute(
        'data-user-content',
        String(video.id).startsWith('extra')
      );
      $('#animation-error').hidden = true;
      refreshPlayer();
      $('#animation-title').focus({ preventScroll: true });
    }

    function closePlayer() {
      screen.pause();
      screen.removeAttribute('src');
      screen.load();
      player.hidden = true;
      if (opener?.isConnected) opener.focus({ preventScroll: true });
    }

    $('#animations-open').onclick = () => play(currentVideo?.id);
    $('#animation-close').onclick = closePlayer;
    $('#animation-download').onclick = () => currentVideo && downloadVideo(currentVideo.id);
    playlist.onchange = () => play(playlist.value);
    $('#animation-module').onchange = () => {
      currentVideo = null;
      refreshPlayer();
      play(playlist.value);
    };
    for (const [id, direction] of [
      ['animation-previous', -1],
      ['animation-next', 1],
    ])
      $('#' + id).onclick = () => {
        const index =
          (playlist.selectedIndex + direction + playlist.options.length) % playlist.options.length;
        play(playlist.options[index].value);
      };
    $('#animation-minimize').onclick = () => {
      const hidden = player.classList.toggle('minimized');
      if (hidden) screen.pause();
      $('#animation-minimize').setAttribute('aria-expanded', String(!hidden));
      $('#animation-minimize').textContent = hidden ? '+' : '−';
    };
    $('#animation-expand').onclick = () => {
      const expanded = player.classList.toggle('expanded');
      $('#animation-expand').setAttribute('aria-pressed', String(expanded));
    };
    screen.onerror = () => {
      $('#animation-error').hidden = false;
    };
    screen.onplay = () => document.dispatchEvent(new Event('mate:video-play'));
    player.addEventListener('keydown', event => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closePlayer();
      }
    });
    document.addEventListener('mate:language', () => {
      if (!player.hidden) refreshPlayer();
    });

    function downloadVideo(id) {
      const video = videoById(id);
      save(new Blob([MateExport.bytes(video.data)], { type: 'video/mp4' }), video.name);
    }

    // PDF links reuse the canonical library, including links opened via file://.
    function openLinkedVideo() {
      if (!location.hash.startsWith('#video=')) return;
      let name;
      try {
        name = decodeURIComponent(location.hash.slice(7));
      } catch {
        return;
      }
      const video = context.BOOK.videos.find(item => item.name === name);
      if (!video) return;
      const tutorial = document.getElementById('tutorial-dialog');
      if (tutorial?.open) tutorial.close();
      play(video.id);
    }

    function library(id) {
      const m = (MateProgress.isUnlocked(id) && moduleById(id)) || context.BOOK.modules[0];
      modal(
        'Le tue animazioni',
        `<p>Associa i video a un modulo, oppure aggiungi un tuo MP4. I file aggiunti rimangono in questa sessione e nel pacchetto che scarichi.</p><label for="library-module" class="smallprint">MODULO</label><br><select id="library-module">${context.BOOK.modules
          .filter(x => MateProgress.isUnlocked(x.id))
          .map(
            x =>
              `<option value="${x.id}" ${x.id === m.id ? 'selected' : ''}>${x.id.slice(1)} · ${esc(x.title)}</option>`
          )
          .join(
            ''
          )}</select><div class="uploadbox"><label for="upload"><b>Aggiungi un’animazione MP4</b></label><input id="upload" type="file" accept="video/mp4,.mp4"><p class="smallprint">Fino a 100 MB per file. Viene collegato al modulo selezionato. L’eventuale compatibilità del codec si verifica nel lettore.</p></div><div id="library-list"></div>`
      );

      function list() {
        const mid = $('#library-module').value;
        $('#library-list').innerHTML = allVideos()
          .filter(v =>
            context.BOOK.modules.some(
              x => MateProgress.isUnlocked(x.id) && linksFor(x.id).includes(v.id)
            )
          )
          .map(
            v =>
              `<div class="video-row"><label><input type="checkbox" data-link="${esc(v.id)}" ${linksFor(mid).includes(v.id) ? 'checked' : ''}>${String(v.id).startsWith('extra') ? `<span data-user-content>${esc(v.title)}</span>` : esc(v.title)}</label><button class="textbutton" data-libdownload="${esc(v.id)}">↓ MP4</button></div>`
          )
          .join('');
        $$('[data-link]').forEach(
          checkbox =>
            (checkbox.onchange = () => {
              const video = videoById(checkbox.dataset.link);
              const selected = new Set(linksFor(mid));
              if (checkbox.checked) selected.add(video.id);
              else selected.delete(video.id);
              context.mediaLinks[mid] = [...selected];
              if (checkbox.checked) context.mutedVideos.delete(video.id);
              render();
            })
        );
        $$('[data-libdownload]').forEach(button => {
          button.onclick = () => downloadVideo(button.dataset.libdownload);
        });
      }

      async function upload(event) {
        const file = event.target.files[0];
        if (!file) return;
        if (!/\.mp4$/i.test(file.name)) {
          toast('Scegli un file con estensione .mp4.');
          return;
        }
        if (file.size > 100 * 1024 * 1024) {
          toast('Il limite del prototipo è 100 MB per file.');
          return;
        }
        try {
          const data = new Uint8Array(await file.arrayBuffer());
          if (data.length < 12 || String.fromCharCode(...data.slice(4, 8)) !== 'ftyp') {
            toast('Il file non presenta una struttura MP4 riconoscibile.');
            return;
          }
          const mid = $('#library-module').value;
          const number = context.extra.length + 1;
          const id = 'extra' + number;
          const name =
            `extra_${number}_` + file.name.normalize('NFKD').replace(/[^a-zA-Z0-9._-]/g, '_');
          context.extra.push({
            id,
            name,
            title: file.name.replace(/\.mp4$/i, ''),
            data,
            bytes: file.size,
          });
          context.mediaLinks[mid] = [...linksFor(mid), id];
          list();
          render();
          toast('MP4 aggiunto e collegato al modulo.');
        } catch (error) {
          toast('Non riesco a leggere questo file.');
        }
      }

      $('#library-module').onchange = list;
      list();
      $('#upload').onchange = upload;
    }

    return Object.freeze({ play, downloadVideo, library, openLinkedVideo, videoURL, closePlayer });
  },
});
