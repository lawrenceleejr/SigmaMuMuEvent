/* The music on the presenter screens (/bg1, /bg2).
 *
 * One playlist, set once in hugo.toml (or per page), played from the bar at
 * the bottom of the screen. Two ways to play it, chosen by what the page has
 * been given:
 *
 *   With a MusicKit developer token -- the real player. Play, Skip, and
 *   Shuffle in the bar, the song that is on in the screen's bottom-right
 *   corner with Apple's wordmark over it, shuffle on from the
 *   start, the whole list on repeat, and the Full screen button starting it
 *   all with one press. Space and the right arrow work while presenting.
 *
 *   Without one -- Apple's own embedded player, opened from the Playlist
 *   button. It plays the list, and whoever is signed in to Apple Music in
 *   this browser gets full songs, but it cannot shuffle and nothing outside it
 *   can press its play button: Apple's embed takes no shuffle setting, and it
 *   is a cross-origin frame. Nor does it say what it is playing -- it posts
 *   nothing to the page -- so while presenting the frame itself goes in the
 *   corner, clipped to the song and its buttons. Fill in a token and the same page becomes the
 *   player above. tools/musickit-token.html makes one.
 *
 * Leaving full screen does not stop the music. A tap to bring the bar back is
 * the commonest thing anyone does to this screen, and it should not silence a
 * room. Pause is in the bar.
 *
 * Everything fails quietly: no token, a refused sign-in, Apple's CDN out of
 * reach -- the screen is the point, and it stays exactly as it was.
 */
(function () {
  var cfg = window.SMM_MUSIC;
  if (!cfg || !cfg.playlist) return;

  var $ = function (id) { return document.getElementById(id); };
  var group = $('player');

  /* ---- without a token: Apple's embed ----------------------------------- */
  if (!cfg.token) {
    var open = $('m-open'), dock = $('dock'), loaded = false;
    if (!open || !dock) return;
    group.hidden = false;
    open.hidden = false;
    $('m-play').hidden = $('m-next').hidden = $('m-shuf').hidden = true;
    open.addEventListener('click', function () {
      // The frame is only fetched the first time it is asked for, so a page
      // nobody plays music from never talks to Apple.
      if (!loaded) {
        var f = document.createElement('iframe');
        f.src = cfg.embed;
        f.title = 'Apple Music playlist';
        f.width = 660; f.height = 450;
        f.allow = 'autoplay *; encrypted-media *; clipboard-write';
        f.setAttribute('sandbox', 'allow-forms allow-popups allow-same-origin allow-scripts ' +
          'allow-storage-access-by-user-activation allow-top-navigation-by-user-activation');
        dock.appendChild(f);
        loaded = true;
        document.body.classList.add('dock-loaded');
        fit();
      }
      // Hidden, never removed: a removed frame stops the music it is playing.
      var shown = document.body.classList.toggle('dock-open');
      open.setAttribute('aria-expanded', shown ? 'true' : 'false');
    });
    /* The two scales. Setting up, the whole player as large as fits above the
       bar, never past Apple's own size. Presenting, the slice at about a sixth
       of the screen's height -- small, but the song has to be readable from
       the room, and the buttons pressable from the laptop. */
    function fit() {
      var w = window.innerWidth, h = window.innerHeight;
      var ds = Math.min(1, (w - 38) / 660, (h * 0.62) / 450);
      var ms = Math.max(0.75, Math.min(1.3, (h * 0.17) / 162));
      dock.style.setProperty('--dock-s', ds.toFixed(3));
      dock.style.setProperty('--mini-s', ms.toFixed(3));
    }
    fit();
    window.addEventListener('resize', fit);

    /* Keep the announcement clear of the player. Whenever the player is on
       screen -- the corner card while presenting, the whole thing while open
       for setting up -- the announcement's band gives up the width from the
       player's left edge to the right of the screen, plus a gutter. Mirrored
       on the left when that keeps more than half the screen for the words,
       so a centred announcement stays centred; otherwise only on the right. */
    var wrap = $('dockwrap'), root = document.documentElement, last = '';
    function reserve() {
      var b = document.body.classList, w = window.innerWidth;
      var shown = loaded && (b.contains('present') || b.contains('dock-open'));
      var r = shown ? Math.round(w - wrap.getBoundingClientRect().left + w * 0.025) : 0;
      // The announcement toggles a class on <body> too; only a real change
      // of space is worth a refit, or the two would answer each other forever.
      var key = r + 'x' + w;
      if (key === last) return;
      last = key;
      if (r > 0) {
        root.style.setProperty('--say-r', r + 'px');
        if (2 * r < w * 0.5) root.style.setProperty('--say-l', r + 'px');
        else root.style.removeProperty('--say-l');
      } else {
        root.style.removeProperty('--say-r');
        root.style.removeProperty('--say-l');
      }
      // bg.js refits the announcement's type to the band it now has
      document.dispatchEvent(new Event('smm:reserve'));
    }
    // Presenting and opening the player are both classes on <body>.
    new MutationObserver(function () { requestAnimationFrame(reserve); })
      .observe(document.body, { attributes: true, attributeFilter: ['class'] });
    window.addEventListener('resize', function () { requestAnimationFrame(reserve); });

    window.SMMMusic = { start: function () {}, key: function () { return false; } };
    return;
  }

  /* ---- with a token: MusicKit ------------------------------------------- */
  var play = $('m-play'), next = $('m-next'), shuf = $('m-shuf');
  var kit = null, queued = false, shuffle = true;

  function label() {
    var playing = kit && kit.isPlaying;
    play.textContent = playing ? 'Pause' : 'Play';
    shuf.textContent = shuffle ? 'Shuffle: on' : 'Shuffle: off';
    shuf.setAttribute('aria-pressed', shuffle ? 'true' : 'false');
    var it = kit && kit.nowPlayingItem;
    if (it) {
      $('np-title').textContent = it.title || '';
      $('np-artist').textContent = it.artistName || '';
    }
    // Paused music is not "now playing"; the corner empties until it resumes.
    document.body.classList.toggle('np-on', !!(it && playing));
  }

  document.addEventListener('musickitloaded', function () {
    try {
      MusicKit.configure({
        developerToken: cfg.token,
        app: { name: cfg.name || 'sigma mu mu', build: '1' },
        storefrontId: cfg.storefront || 'us',
      }).then(function (m) {
        kit = m;
        kit.addEventListener('playbackStateDidChange', label);
        kit.addEventListener('nowPlayingItemDidChange', label);
        group.hidden = false;
        label();
      }, function () {});
    } catch (e) {}
  });

  // authorize() opens Apple's sign-in window, so it has to be the first thing
  // a click does: after an await the browser no longer counts the gesture and
  // blocks the window.
  function signIn() {
    if (!kit) return Promise.reject(new Error('no kit'));
    return kit.isAuthorized ? Promise.resolve() : kit.authorize();
  }

  /* Shuffle from the first song. MusicKit's shuffle reorders what is queued
     but can leave the list's first song first, so the start is also a random
     place in the shuffled order -- and with the list on repeat, wherever it
     starts it still comes round to every song. */
  function begin() {
    return signIn()
      .then(function () { return kit.setQueue({ playlist: cfg.playlist, startPlaying: false }); })
      .then(function () {
        queued = true;
        kit.repeatMode = 2;                 // all
        kit.shuffleMode = shuffle ? 1 : 0;  // songs : off
        var n = kit.queue && kit.queue.length;
        if (shuffle && n > 1) return kit.changeToMediaAtIndex(Math.floor(Math.random() * n));
        return kit.play();
      });
  }

  function toggle() {
    if (!kit) return;
    if (!queued) { begin().catch(function () {}); return; }
    (kit.isPlaying ? kit.pause() : kit.play());
  }
  function skip() { if (kit && queued) { try { kit.skipToNextItem(); } catch (e) {} } }

  play.addEventListener('click', toggle);
  next.addEventListener('click', skip);
  shuf.addEventListener('click', function () {
    shuffle = !shuffle;
    if (kit && queued) { try { kit.shuffleMode = shuffle ? 1 : 0; } catch (e) {} }
    label();
  });

  window.SMMMusic = {
    // Called by the Full screen button, inside its click, so the sign-in
    // window is still allowed to open. Starts once; after that it leaves
    // alone whatever the bar has been told.
    start: function () { if (kit && !queued) begin().catch(function () {}); },
    // Keys while presenting, when the bar is gone. True if handled.
    key: function (e) {
      if (e.key === ' ' || e.key === 'Spacebar') { toggle(); return true; }
      if (e.key === 'ArrowRight') { skip(); return true; }
      return false;
    },
  };
})();
