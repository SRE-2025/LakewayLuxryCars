/* Lakeway Luxury Car Suites — shared behavior (20-page) */
(function(){
  document.body.classList.remove('no-js');
  var header=document.getElementById('header');
  if(header){var s=function(){header.classList.toggle('scrolled',window.scrollY>40)};window.addEventListener('scroll',s);s();}
  var burger=document.getElementById('hamburger'), links=document.getElementById('navLinks');
  if(burger&&links){
    if(!window.__navBound) burger.addEventListener('click',function(){links.classList.toggle('open')}); // the inline boot script already handles the button
    links.querySelectorAll('a').forEach(function(a){a.addEventListener('click',function(){links.classList.remove('open')})});
  }
  // Reveal engine — scroll-position based (no IntersectionObserver dependency)
  document.querySelectorAll('.split-media, .model-media, .contact-photo, .showcase-main').forEach(function(el){el.classList.add('reveal-img')});
  var revealEls=Array.prototype.slice.call(document.querySelectorAll('.reveal, .reveal-img'));
  function checkReveals(){
    var vh=window.innerHeight;
    for(var i=revealEls.length-1;i>=0;i--){
      var el=revealEls[i], r=el.getBoundingClientRect();
      var vis=r.top<vh*0.9 && r.bottom>vh*0.05;
      var replay=el.closest('.statement');
      if(vis){el.classList.add('in'); if(!replay) revealEls.splice(i,1);}
      else if(replay){el.classList.remove('in');}
    }
  }
  // panels join the reveal engine (staggered text rise)
  document.querySelectorAll('.panel').forEach(function(el){revealEls.push(el)});
  // scroll progress hairline
  var prog=document.createElement('div'); prog.className='scroll-progress'; document.body.appendChild(prog);
  // parallax depth on panel backgrounds
  var pxPanels=Array.prototype.slice.call(document.querySelectorAll('.panel .bg img'));
  function fx(){
    var vh=window.innerHeight;
    var max=document.body.scrollHeight-vh;
    prog.style.width=(max>0?(window.scrollY/max*100):0)+'%';
    for(var i=0;i<pxPanels.length;i++){
      var r=pxPanels[i].parentElement.getBoundingClientRect();
      if(r.bottom<0||r.top>vh) continue;
      var t=((r.top+r.height/2)/vh-0.5)*36;
      pxPanels[i].style.transform='translateY('+t.toFixed(1)+'px) scale(1.12)';
    }
  }
  let framePending = false;
  function syncLayout() {
    if (framePending) return;
    framePending = true;
    requestAnimationFrame(() => {
      framePending = false;
      checkReveals();
      fx();
    });
  }
  for (const event of ['scroll', 'resize', 'load', 'pageshow']) window.addEventListener(event, syncLayout, {passive:true});
  if ('ResizeObserver' in window) new ResizeObserver(syncLayout).observe(document.body);
  syncLayout();
  // entrance choreography
  setTimeout(function(){document.body.classList.add('entered')},90);
  // magnetic buttons
  document.querySelectorAll('.btn').forEach(function(b){
    b.style.transition=b.style.transition||'';
    b.addEventListener('mousemove',function(e){
      var r=b.getBoundingClientRect();
      var dx=(e.clientX-(r.left+r.width/2))/r.width, dy=(e.clientY-(r.top+r.height/2))/r.height;
      b.style.transform='translate('+(dx*7).toFixed(1)+'px,'+(dy*5).toFixed(1)+'px)';
    });
    b.addEventListener('mouseleave',function(){ b.style.transform=''; });
  });

  // FAQ accordion
  document.querySelectorAll('.faq-q').forEach(function(q){
    q.setAttribute('aria-expanded',q.parentElement.classList.contains('open')?'true':'false');
    q.addEventListener('click',function(){var o=q.parentElement.classList.toggle('open');q.setAttribute('aria-expanded',o?'true':'false');});
  });

  const form = document.getElementById('contactForm');
  if (!form) return;
  const field = id => form.querySelector('#' + id)?.value.trim() || '';
  const note = document.getElementById('formNote');
  const submit = form.querySelector('button[type=submit]');
  const showing = Boolean(form.querySelector('#dt'));
  const query = new URLSearchParams(location.search);
  const unit = query.get('unit') || query.get('model');
  if (unit && form.elements.msg) {
    form.elements.msg.value = showing ? 'I would like to tour ' + unit + '.' : 'Please send details about ' + unit + '.';
    if (/homesite/i.test(unit) && form.elements.ty) {
      const option = Array.from(form.elements.ty.options).find(item => /homesite/i.test(item.value));
      if (option) form.elements.ty.value = option.value;
    }
  }
  if (showing) {
    const today = new Intl.DateTimeFormat('en-CA', {timeZone:'America/Chicago',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
    form.elements.dt.min = today;
  }
  let busy = false;
  let requestId;
  form.addEventListener('input', () => { if (!busy) requestId = undefined; });
  async function post(url, payload, fallback) {
    const response = await fetch(url, {
      method: 'POST', keepalive: true, signal: AbortSignal.timeout(18000),
      headers: {'Content-Type': fallback ? 'application/json' : 'text/plain;charset=utf-8', 'Accept': 'application/json'},
      body: JSON.stringify(payload)
    });
    if (!response.ok) throw new Error('Request failed');
    const result = await response.json();
    if (!fallback && result.saved === true && result.receipt === payload.Submission_ID) return 'saved';
    if (fallback ? ![true,'true'].includes(result.success) : result.ok !== true) throw new Error('Request unconfirmed');
    return 'confirmed';
  }
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (busy || !form.reportValidity()) return;
    if (field('hp')) { note.textContent = 'Thank you for your inquiry.'; return; }
    if (!field('fn') || !field('ln') || !field('em')) { note.textContent = 'Please enter your name and email.'; return; }
    busy = true;
    submit.disabled = true;
    submit.textContent = 'Sending…';
    requestId ||= Array.from(crypto.getRandomValues(new Uint32Array(4)), value => value.toString(16).padStart(8, '0')).join('');
    const payload = {
      Submission_ID: requestId, Name: field('fn') + ' ' + field('ln'), Email: field('em'), Phone: field('ph'),
      Inquiry: showing ? 'Private showing request' : field('ty'), Preferred_Date: field('dt'), Preferred_Time: field('tm'),
      Message: field('msg'), Source_Page: document.title + ' — ' + location.href,
      _subject: 'New lead — ' + document.title, _template: 'table'
    };
    let channel = 'sheet';
    let saved = false;
    try {
      saved = await post(form.action, payload, false) === 'saved';
      if (saved) throw new Error('Email notification pending');
    } catch {
      channel = 'backup_email';
      try {
        await post('https://formsubmit.co/ajax/lakewayluxurycarsuites@gmail.com', payload, true);
      } catch {
        if (saved) channel = 'sheet_only';
        else {
          note.innerHTML = 'We could not confirm receipt. Please call <a href="tel:+15127539942">512-753-9942</a> or email <a href="mailto:Paul@TheDanielsTeamAustin.com">the listing team</a>.';
          submit.textContent = 'Try again';
          submit.disabled = false;
          busy = false;
          return;
        }
      }
    }
    if (channel === 'sheet_only') note.innerHTML = 'Your request was saved. For an immediate response, call the listing team at <a href="tel:+15127539942">512-753-9942</a>.';
    else note.textContent = showing ? 'Your showing request was received. The listing team will confirm your appointment within one business day.' : 'Your inquiry was received. The listing team will be in touch.';
    submit.textContent = 'Request received';
    form.reset();
    const leadType = showing ? 'showing_request' : 'property_inquiry';
    if (typeof window.gtag === 'function') {
      window.gtag('event', 'generate_lead', {lead_type:leadType, submission_channel:channel, transaction_id:requestId});
      const destination = form.dataset.adsConversion;
      if (destination) window.gtag('event', 'conversion', {send_to:destination, transaction_id:requestId});
    }
    if (typeof window.fbq === 'function') window.fbq('track','Lead', {content_name:leadType}, {eventID:requestId});
  });

})();

/* Interactive site plan */
(function(){
  const plan = document.getElementById('plan');
  if (!plan) return;
  const detail = document.getElementById('suiteDetail');
  const flagship = detail.innerHTML;
  const units = Array.from(plan.querySelectorAll('.unit'));
  function select(unit) {
    const number = unit.dataset.id;
    units.forEach(item => {
      item.setAttribute('aria-pressed', String(item === unit));
      item.classList.toggle('selected', item === unit);
    });
    if (number === 'L1') detail.innerHTML = flagship;
    else {
      const title = document.createElement('h3');
      title.textContent = 'Homesite inquiry · ' + number;
      const copy = document.createElement('p');
      copy.textContent = 'This location is shown on the concept plan. Ask the listing team about parcel dimensions, release timing and current availability.';
      const link = document.createElement('a');
      link.className = 'btn btn-solid';
      link.href = 'contact.html?unit=' + encodeURIComponent('Proposed homesite ' + number) + '#contactForm';
      link.textContent = 'Inquire about this homesite';
      detail.replaceChildren(title, copy, link);
    }
  }
  units.forEach(unit => {
    unit.setAttribute('role','button');
    unit.setAttribute('tabindex','0');
    unit.setAttribute('aria-controls','suiteDetail');
    unit.setAttribute('aria-label', unit.dataset.id === 'L1' ? 'Flagship residence' : 'Proposed location ' + unit.dataset.id);
    unit.addEventListener('click', () => select(unit));
    unit.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); select(unit); }
    });
  });
  select(units[0]);

})();
/* Lightbox — full-screen viewer with a public API (window.LB) */
(function(){
  var lb=document.createElement('div'); lb.className='lightbox';
  lb.innerHTML='<button class="lb-close" aria-label="Close">&times;</button><button class="lb-prev" aria-label="Previous">&#8249;</button><img alt="Photo"/><button class="lb-next" aria-label="Next">&#8250;</button><div class="lb-count"></div>';
  document.body.appendChild(lb);
  var lbImg=lb.querySelector('img'), count=lb.querySelector('.lb-count'), list=[], idx=0;
  function show(i){ if(!list.length) return; idx=(i+list.length)%list.length; lbImg.src=list[idx]; count.textContent=(idx+1)+' / '+list.length; }
  function open(srcs,i){ list=srcs; show(i||0); lb.classList.add('open'); document.body.style.overflow='hidden'; }
  function close(){ lb.classList.remove('open'); document.body.style.overflow=''; }
  lb.querySelector('.lb-close').addEventListener('click',close);
  lb.querySelector('.lb-prev').addEventListener('click',function(e){ e.stopPropagation(); show(idx-1); });
  lb.querySelector('.lb-next').addEventListener('click',function(e){ e.stopPropagation(); show(idx+1); });
  lb.addEventListener('click',function(e){ if(e.target===lb) close(); });
  document.addEventListener('keydown',function(e){
    if(!lb.classList.contains('open')) return;
    if(e.key==='Escape') close();
    if(e.key==='ArrowLeft') show(idx-1);
    if(e.key==='ArrowRight') show(idx+1);
  });
  window.LB={open:open};
  // auto-bind static galleries (campaign graphics etc.)
  var autos=Array.prototype.slice.call(document.querySelectorAll('.gal-grid img, .campaign-grid img'));
  var srcs=autos.map(function(im){ return im.currentSrc||im.src; });
  autos.forEach(function(im,i){ im.style.cursor='zoom-in'; im.addEventListener('click',function(){ open(srcs.slice(),i); }); });
})();

/* Hero slideshow — slow crossfade (homepage) */
(function(){
  var hero=document.getElementById('heroSlides'); if(!hero) return;
  var slides=hero.querySelectorAll('.hero-media img.hs'); if(slides.length<2) return;
  var i=0;
  setInterval(function(){
    slides[i].classList.remove('on');
    i=(i+1)%slides.length;
    slides[i].classList.add('on');
  }, 6500);
})();

/* Flagship showcase — photo browser (residences) */
(function(){
  var sc=document.getElementById('showcase'); if(!sc) return;
  var P=function(n){ return 'assets/img/property/photo-'+n+'.jpg'; };
  var IDS=['00','05','06','35','36','07','08','09','10','12','13','14','16','17','18','20','21','22','24','26','28','30','33','01','02','03','04','37','38'];
  var thumbsEl=document.getElementById('scThumbs'),
      mainEl=document.getElementById('scMain'), countEl=document.getElementById('scCount');
  var idx=0;
  function renderMain(){
    mainEl.style.opacity=0;
    mainEl.onload=function(){ mainEl.style.opacity=1; };
    mainEl.src=P(IDS[idx]);
    if (mainEl.complete && mainEl.naturalWidth) mainEl.style.opacity=1;
    countEl.textContent=(idx+1)+' / '+IDS.length;
    var ths=thumbsEl.querySelectorAll('img');
    ths.forEach(function(t,j){ t.classList.toggle('on', j===idx); t.setAttribute('aria-pressed', String(j===idx)); });
    var on=ths[idx]; if(document.activeElement?.closest('#showcase') && on?.scrollIntoView) on.scrollIntoView({block:'nearest',inline:'center',behavior:'smooth'});
  }
  IDS.forEach(function(n,j){
    var t=document.createElement('img');
    t.src='assets/img/web/thumb-'+n+'.webp'; t.loading='lazy'; t.decoding='async'; t.alt='Photo '+(j+1);
    t.tabIndex=0; t.setAttribute('role','button');
    t.addEventListener('click',function(){ idx=j; renderMain(); });
    t.addEventListener('keydown',function(event){ if(event.key==='Enter' || event.key===' '){event.preventDefault(); t.click();} });
    thumbsEl.appendChild(t);
  });
  sc.querySelector('.sc-prev').addEventListener('click',function(){ idx=(idx-1+IDS.length)%IDS.length; renderMain(); });
  sc.querySelector('.sc-next').addEventListener('click',function(){ idx=(idx+1)%IDS.length; renderMain(); });
  sc.querySelector('.sc-expand').addEventListener('click',function(){ if(window.LB) LB.open(IDS.map(P), idx); });
  mainEl.addEventListener('click',function(){ if(window.LB) LB.open(IDS.map(P), idx); });
  mainEl.style.cursor='zoom-in';
  renderMain();
})();

/* Supercar carousel — auto-advance, arrows, dots, swipe */
(function(){
  var car=document.getElementById('carCarousel'); if(!car) return;
  var track=car.querySelector('.car-track'), slides=car.querySelectorAll('.car-slide'), dots=car.querySelector('.car-dots');
  var n=slides.length, i=0, timer=null;
  for(var d=0; d<n; d++){ var b=document.createElement('button'); b.setAttribute('aria-label','Slide '+(d+1)); (function(k){ b.addEventListener('click',function(){ go(k,true); }); })(d); dots.appendChild(b); }
  var dotEls=dots.querySelectorAll('button');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let visible = false;
  function loadSlide(index) {
    const template = slides[index].querySelector('template');
    if (template) template.replaceWith(template.content.cloneNode(true));
  }
  function go(k,manual){
    i=(k+n)%n;
    loadSlide(i);
    if (visible) loadSlide((i+1)%n);
    track.style.transform='translateX(-'+(i*100)+'%)';
    dotEls.forEach(function(el,j){ el.classList.toggle('on', j===i); });
    if(manual) restart();
  }
  function restart(){
    clearInterval(timer);
    if (visible && !document.hidden && !reduced.matches && !car.matches(':hover, :focus-within'))
      timer=setInterval(() => go(i+1), 5000);
  }
  new IntersectionObserver(entries => {
    visible = entries[0].isIntersecting;
    if (visible) loadSlide((i+1)%n);
    restart();
  }).observe(car);
  reduced.addEventListener('change', restart);
  document.addEventListener('visibilitychange', restart);
  car.addEventListener('focusin', restart);
  car.addEventListener('focusout', () => requestAnimationFrame(restart));
  car.querySelector('.car-prev').addEventListener('click',function(){ go(i-1,true); });
  car.querySelector('.car-next').addEventListener('click',function(){ go(i+1,true); });
  car.addEventListener('mouseenter',function(){ if(timer) clearInterval(timer); });
  car.addEventListener('mouseleave',restart);
  var x0=null;
  car.addEventListener('touchstart',function(e){ x0=e.touches[0].clientX; },{passive:true});
  car.addEventListener('touchend',function(e){
    if(x0===null) return;
    var dx=e.changedTouches[0].clientX-x0;
    if(Math.abs(dx)>40) go(i+(dx<0?1:-1),true);
    x0=null;
  },{passive:true});
  go(0); restart();
})();

/* Animated stat counters — numbers count up when scrolled into view */
(function(){
  var stats=Array.prototype.slice.call(document.querySelectorAll('.stat .n'));
  if(!stats.length) return;
  function runCounter(el){
    var m=el.textContent.trim().match(/^([\d,]+)$/); if(!m) return;
    var target=parseInt(m[1].replace(/,/g,''),10), t0=null;
    function step(ts){
      if(!t0) t0=ts;
      var p=Math.min(1,(ts-t0)/1400); p=1-Math.pow(1-p,3);
      el.textContent=Math.round(target*p).toLocaleString('en-US');
      if(p<1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  function checkStats(){
    var vh=window.innerHeight;
    for(var i=stats.length-1;i>=0;i--){
      var r=stats[i].getBoundingClientRect();
      if(r.top<vh*0.88 && r.bottom>0){ runCounter(stats[i]); stats.splice(i,1); }
    }
    if(!stats.length){ window.removeEventListener('scroll',onSt); }
  }
  var stLast=0;
  function onSt(){ var n=Date.now(); if(n-stLast<120) return; stLast=n; checkStats(); }
  window.addEventListener('scroll',onSt,{passive:true});
  checkStats(); setTimeout(checkStats,350);
  var stTimer=setInterval(function(){ checkStats(); if(!stats.length) clearInterval(stTimer); },450);
})();

/* Subtle hero parallax (subpages; homepage keeps its slow zoom) */
(function(){
  var hero=document.querySelector('.hero:not(.kenburns):not(.arrival) .hero-media img');
  if(!hero) return;
  var ticking=false;
  window.addEventListener('scroll',function(){
    if(ticking) return; ticking=true;
    requestAnimationFrame(function(){
      var y=window.scrollY;
      if(y<window.innerHeight) hero.style.transform='translateY('+(y*0.16)+'px) scale(1.06)';
      ticking=false;
    });
  },{passive:true});
})();

/* Instagram feed — replace the curated grid with live posts when available */
(function(){
  var grid=document.querySelector('.ig-grid');
  if(!grid||!window.fetch) return;
  fetch('assets/data/instagram.json',{cache:'no-cache'})
    .then(function(r){return r.ok?r.json():[];})
    .then(function(posts){
      if (!Array.isArray(posts)) return;
      const links = [];
      for (const post of posts.slice(0, 3)) {
        if (!/^https:\/\/(?:www\.)?instagram\.com\/(?:p|reel|tv)\//.test(post.permalink) ||
            !/^assets\/img\/instagram\/[\w.-]+\.(jpg|webp|png)$/.test(post.img)) continue;
        const link = document.createElement('a');
        link.href = post.permalink;
        link.target = '_blank';
        link.rel = 'noopener';
        link.className = 'ig-cell';
        const img = document.createElement('img');
        img.src = post.img;
        img.alt = post.caption || 'View this post on Instagram';
        img.loading = 'lazy';
        link.append(img);
        links.push(link);
      }
      if (links.length) {
        grid.replaceChildren(...links);
        grid.previousElementSibling.textContent = 'From our Instagram';
      }
    })
    .catch(function(){});
})();

/* Deferred embeds — load an iframe only when the visitor scrolls near it */
(function(){
  var frames=document.querySelectorAll('iframe[data-src]');
  if(!frames.length) return;
  var load=function(f){ if(f.getAttribute('data-src')){ f.src=f.getAttribute('data-src'); f.removeAttribute('data-src'); } };
  if(!('IntersectionObserver' in window)){ frames.forEach(load); return; }
  var io=new IntersectionObserver(function(es){ es.forEach(function(e){ if(e.isIntersecting){ load(e.target); io.unobserve(e.target); } }); },{rootMargin:'400px 0px'});
  frames.forEach(function(f){ io.observe(f); });
})();

/* Keep the poster visible while the page loads and when visitors prefer less motion. */
(function () {
  const film = document.getElementById('galleryFilm');
  if (!film) return;
  const toggle = document.getElementById('filmToggle');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const connection = navigator.connection;
  const conserveData = () => connection?.saveData || ['slow-2g','2g','3g'].includes(connection?.effectiveType);
  let enabled = !reduce.matches && !conserveData();
  let visible = false;
  const update = () => {
    if (!enabled || !visible || document.hidden) { film.pause(); return; }
    if (!film.getAttribute('src')) film.src = matchMedia('(max-width:860px)').matches
      ? 'assets/video/gallery-loop-mobile.mp4' : 'assets/video/gallery-loop.mp4';
    film.play().catch(() => {});
  };
  toggle.hidden = false;
  film.addEventListener('playing', () => { film.classList.add('ready'); });
  film.addEventListener('error', () => { film.classList.remove('ready'); toggle.hidden = true; });
  film.addEventListener('play', () => { toggle.textContent = 'Pause film'; });
  film.addEventListener('pause', () => { toggle.textContent = 'Play film'; });
  toggle.addEventListener('click', () => { enabled = film.paused; update(); });
  reduce.addEventListener('change', () => { enabled = !reduce.matches && !conserveData(); update(); });
  document.addEventListener('visibilitychange', update);
  const start = () => new IntersectionObserver(entries => {
    visible = entries[0].isIntersecting;
    update();
  }).observe(film);
  if (document.readyState === 'complete') start();
  else window.addEventListener('load', start, {once:true});
})();
