/* Keep the room guide linkable while visitors choose a space and photo. */
(() => {
  const guide = document.querySelector('.suite-amenities');
  if (!guide) return;
  const nav = guide.querySelector('.space-nav');
  const tabs = Array.from(nav.querySelectorAll('a[href^="#"]'));
  const rooms = tabs.map(tab => document.getElementById(tab.hash.slice(1)));

  function select(index, animate = false) {
    tabs.forEach((tab, i) => {
      const active = i === index;
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
      rooms[i].hidden = !active;
      rooms[i].classList.toggle('is-entering', active && animate);
    });
  }

  function indexFromAddress() {
    const index = tabs.findIndex(tab => tab.hash === location.hash);
    return index < 0 ? 0 : index;
  }

  function choose(index) {
    select(index, true);
    if (location.hash !== tabs[index].hash) {
      history.pushState(null, '', tabs[index].hash);
    }
  }

  nav.setAttribute('role', 'tablist');
  tabs.forEach((tab, i) => {
    const room = rooms[i];
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-controls', room.id);
    room.setAttribute('role', 'tabpanel');
    room.setAttribute('aria-labelledby', tab.id);
    tab.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
      event.preventDefault();
      choose(i);
    });
    tab.addEventListener('keydown', event => {
      const destinations = {ArrowLeft:(i + tabs.length - 1) % tabs.length, ArrowRight:(i + 1) % tabs.length, Home:0, End:tabs.length - 1, ' ':i};
      if (!Object.hasOwn(destinations, event.key)) return;
      event.preventDefault();
      const index = destinations[event.key];
      choose(index);
      tabs[index].focus();
    });

    const fullSize = room.querySelector('.space-enlarge');
    const photo = fullSize.querySelector('img');
    const caption = room.querySelector('.space-caption');
    const views = room.querySelectorAll('.space-views a');
    views.forEach(view => view.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
      event.preventDefault();
      fullSize.href = view.href;
      fullSize.setAttribute('aria-label', 'Open full-size photo: ' + view.dataset.alt);
      photo.height = Number(view.dataset.height);
      photo.alt = view.dataset.alt;
      photo.srcset = view.dataset.srcset;
      photo.src = view.href;
      caption.textContent = view.dataset.caption;
      views.forEach(link => {
        if (link === view) link.setAttribute('aria-current', 'true');
        else link.removeAttribute('aria-current');
      });
    }));
  });

  select(indexFromAddress());
  window.addEventListener('hashchange', () => select(indexFromAddress()));
})();
