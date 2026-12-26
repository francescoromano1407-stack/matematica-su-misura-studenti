/* Persistent presentation controls. They do not rebuild the current study view. */
const MateShell = Object.freeze({
  init(context) {
    const { $, MateI18n } = context;

    function initTheme() {
      const root = document.documentElement;
      const toggle = $('#theme-toggle');
      function update() {
        const dark = root.dataset.theme === 'dark';
        toggle.setAttribute('aria-pressed', String(dark));
        toggle.setAttribute('aria-label', MateI18n.t(dark ? 'Tema chiaro' : 'Tema scuro'));
        toggle.title = MateI18n.t(dark ? 'Passa al tema chiaro' : 'Passa al tema scuro');
        $('#theme-label').textContent = MateI18n.t(dark ? 'Tema chiaro' : 'Tema scuro');
        document.querySelector('meta[name="theme-color"]').content = dark ? '#16211f' : '#183f39';
      }
      toggle.addEventListener('click', () => {
        root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
        try {
          localStorage.setItem('mate-theme-v1', root.dataset.theme);
        } catch {}
        update();
      });
      document.addEventListener('mate:language', update);
      update();
    }

    function initSidebar() {
      const sidebar = $('#site-sidebar');
      const toggle = $('#sidebar-toggle');
      const key = 'mate-sidebar-collapsed-v1';
      let collapsed = false;
      try {
        collapsed = localStorage.getItem(key) === 'true';
      } catch {}
      function update() {
        sidebar.hidden = collapsed;
        document.body.classList.toggle('sidebar-collapsed', collapsed);
        toggle.setAttribute('aria-expanded', String(!collapsed));
        toggle.textContent = MateI18n.t(collapsed ? 'Apri menu' : 'Chiudi menu');
      }
      toggle.addEventListener('click', () => {
        collapsed = !collapsed;
        update();
        try {
          localStorage.setItem(key, String(collapsed));
        } catch {}
      });
      document.addEventListener('mate:language', update);
      update();
    }

    initTheme();
    initSidebar();
  },
});
