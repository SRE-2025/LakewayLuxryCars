/* Keep the room guide linkable while visitors choose a space and photo. */
(() => {
  const guide = document.querySelector('.suite-amenities');
  if (!guide) return;
  const nav = guide.querySelector('.space-nav');
  const tabs = Array.from(nav.querySelectorAll('a[href^="#"]'));
  const rooms = tabs.map(tab => document.getElementById(tab.hash.slice(1)));
  const viewer = guide.querySelector('.space-viewer');
  if (!viewer) return;
  const imageArea = viewer.querySelector('.viewer-image');
  const viewerPhoto = imageArea.querySelector('img');
  const viewerStatus = viewer.querySelector('.viewer-status');
  const switchButton = viewer.querySelector('.viewer-switch');
  const zoomButton = viewer.querySelector('.viewer-zoom');
  let stepView;

  function resetZoom() {
    imageArea.classList.remove('is-zoomed');
    imageArea.removeAttribute('tabindex');
    zoomButton.textContent = 'Zoom in';
  }
  function updateZoomButton() {
    if (viewer.open && !imageArea.classList.contains('is-zoomed')) {
      zoomButton.hidden = viewerPhoto.naturalWidth <= viewerPhoto.clientWidth + 1;
    }
  }
  viewerPhoto.addEventListener('load', updateZoomButton);
  window.addEventListener('resize', updateZoomButton);
  zoomButton.addEventListener('click', () => {
    if (imageArea.classList.contains('is-zoomed')) {
      resetZoom();
    } else {
      imageArea.classList.add('is-zoomed');
      imageArea.tabIndex = 0;
      imageArea.scrollLeft = (imageArea.scrollWidth - imageArea.clientWidth) / 2;
      imageArea.scrollTop = (imageArea.scrollHeight - imageArea.clientHeight) / 2;
      imageArea.focus({preventScroll:true});
      zoomButton.textContent = 'Fit photo';
    }
  });
  switchButton.addEventListener('click', () => stepView(1));
  viewer.addEventListener('keydown', event => {
    if (event.target === imageArea && imageArea.classList.contains('is-zoomed')) return;
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    stepView(event.key === 'ArrowLeft' ? -1 : 1);
  });
  viewer.addEventListener('close', () => {
    stepView = undefined;
    resetZoom();
  });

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
    const views = Array.from(room.querySelectorAll('.space-views a'));
    let current = 0;
    function displayView(index) {
      const view = views[index];
      current = index;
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
    }

    views.forEach((view, index) => view.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
      event.preventDefault();
      displayView(index);
    }));

    if (typeof viewer.showModal === 'function') {
      fullSize.setAttribute('aria-haspopup', 'dialog');
      fullSize.addEventListener('click', event => {
        if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
        event.preventDefault();
        viewer.querySelector('h2').textContent = tab.textContent;
        function showLargeView() {
          const view = views[current];
          resetZoom();
          viewerPhoto.alt = view.dataset.alt;
          viewerPhoto.src = view.href;
          viewerStatus.textContent = (current + 1) + ' of ' + views.length + ' · ' + view.dataset.caption;
          switchButton.textContent = 'Show ' + views[(current + 1) % views.length].textContent.toLowerCase();
        }
        stepView = direction => {
          displayView((current + direction + views.length) % views.length);
          showLargeView();
        };
        showLargeView();
        fullSize.focus({preventScroll:true});
        viewer.showModal();
        updateZoomButton();
      });
    }
  });

  select(indexFromAddress());
  window.addEventListener('hashchange', () => select(indexFromAddress()));
})();
