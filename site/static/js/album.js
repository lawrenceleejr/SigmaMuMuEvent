/* The photo slideshow on /bg2.
 *
 * The meeting's shared Google Photos album, read into site/data/album.json
 * at build time by render/album.py (Google offers no way to read or frame a
 * shared album from a page). The Photos button in the bar, or P while
 * presenting, starts and stops it.
 *
 * It shows in the open space under the title, never over it: a photo of the
 * screen should still say which meeting it is. The box keeps clear of the
 * music card and an announcement the same way the announcement keeps clear
 * of the card, by reading the --say-l / --say-r reservations music.js sets,
 * and it gives way vertically to an announcement when one is up -- stepping
 * aside altogether if what is left would make a photo a postage stamp.
 *
 * Beside the photo, on the left, an invitation to add one; on the right, a
 * QR code to the album (site/static/img/album-qr.svg, made by album.py).
 *
 * Each photo is fitted inside the box at its own aspect ratio, with the same
 * stacked shadow as bg1's image, held for seven seconds and crossfaded into
 * the next. Google serves any size asked for, so each is fetched at the box's
 * size in device pixels and no larger; the one after is fetched in advance so
 * a fade never waits on the network. The order is shuffled every pass. A photo
 * that fails to load is skipped.
 */
(function () {
  var list = window.SMM_ALBUM;
  var box = document.getElementById('album');
  var btn = document.getElementById('album-btn');
  if (!list || !list.length || !box || !btn) return;

  var body = document.body, root = document.documentElement;
  var stage = box.querySelector('.album-stage') || box;
  var imgs = stage.querySelectorAll('img');
  var HOLD = 7000;
  var front = 0, timer = 0, on = false, run = 0;
  var order = [], pos = 0;

  function shuffle() {
    order = list.map(function (_, k) { return k; });
    for (var k = order.length - 1; k > 0; k--) {
      var j = Math.floor(Math.random() * (k + 1)), t = order[k]; order[k] = order[j]; order[j] = t;
    }
    pos = 0;
  }
  function take() {
    if (pos >= order.length) shuffle();
    return list[order[pos++]];
  }
  function peek() { return list[order[pos < order.length ? pos : 0]]; }

  /* The box: from under the title block to above the bar (or the bottom
     margin while presenting), or above an announcement when one is up. */
  function layout() {
    var vh = window.innerHeight;
    var foot = document.querySelector('#type .foot');
    var top = (foot ? foot.getBoundingClientRect().bottom : vh * 0.38) + vh * 0.045;
    var bottom = vh * 0.052;
    if (!body.classList.contains('present')) {
      var bar = document.getElementById('bar');
      if (bar) bottom += bar.offsetHeight;
    }
    if (body.classList.contains('has-say')) {
      var say = document.getElementById('say');
      if (say) bottom = Math.max(bottom, vh - say.getBoundingClientRect().top + vh * 0.03);
    }
    // An announcement can leave too little room for a photo to be anything but
    // a stamp; below a quarter of the screen the photos step aside until it is
    // cleared, and the announcement has the space.
    body.classList.toggle('album-squeezed', vh - bottom - top < vh * 0.25);
    root.style.setProperty('--album-top', Math.round(top) + 'px');
    root.style.setProperty('--album-bottom', Math.round(bottom) + 'px');
    for (var k = 0; k < imgs.length; k++) if (imgs[k]._p) fit(imgs[k], imgs[k]._p);
  }
  function fit(img, p) {
    var r = stage.getBoundingClientRect();
    var s = Math.min(r.width / p.w, r.height / p.h);
    img.style.width = Math.round(p.w * s) + 'px';
    img.style.height = Math.round(p.h * s) + 'px';
  }
  function src(p) {
    var r = stage.getBoundingClientRect(), d = Math.min(2, window.devicePixelRatio || 1);
    var w = Math.max(320, Math.min(2560, Math.round(r.width * d)));
    var h = Math.max(240, Math.min(2560, Math.round(r.height * d)));
    return p.u + '=w' + w + '-h' + h;
  }

  function show() {
    var mine = run, p = take(), back = imgs[1 - front];
    back.onload = function () {
      if (mine !== run) return;               // stopped, or restarted, meanwhile
      back._p = p;
      fit(back, p);
      back.classList.add('on');
      imgs[front].classList.remove('on');
      front = 1 - front;
      new Image().src = src(peek());          // the next one, ahead of time
      timer = setTimeout(show, HOLD);
    };
    back.onerror = function () { if (mine === run) timer = setTimeout(show, 300); };
    back.src = src(p);
  }

  function start() {
    on = true; run++;
    body.classList.add('album-on');
    btn.setAttribute('aria-pressed', 'true');
    btn.textContent = 'Photos: on';
    if (!order.length) shuffle();
    resize();
    show();
  }
  function stop() {
    on = false; run++;
    clearTimeout(timer);
    body.classList.remove('album-on');
    btn.setAttribute('aria-pressed', 'false');
    btn.textContent = 'Photos';
    for (var k = 0; k < imgs.length; k++) imgs[k].classList.remove('on');
    resize();
  }
  // bg.js sets an announcement smaller while photos are up; tell it to refit,
  // and lay the box out again once it has.
  function resize() {
    document.dispatchEvent(new Event('smm:reserve'));
    layout();
  }
  btn.addEventListener('click', function (e) { e.stopPropagation(); (on ? stop : start)(); });
  document.addEventListener('keydown', function (e) {
    if (!body.classList.contains('present') || e.repeat) return;
    if (e.key === 'p' || e.key === 'P') { e.preventDefault(); (on ? stop : start)(); }
  });

  // Presenting, the bar, an announcement, the music card: all change the space.
  function soon() { requestAnimationFrame(function () { requestAnimationFrame(layout); }); }
  new MutationObserver(soon).observe(body, { attributes: true, attributeFilter: ['class'] });
  window.addEventListener('resize', soon);
  document.addEventListener('smm:reserve', soon);
  var input = document.getElementById('say-input');
  if (input) input.addEventListener('input', soon);
  layout();
})();
