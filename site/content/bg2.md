---
title: "Presenter background — USMCC meeting"
layout: bg
# This screen was /bg before there were two of them; the old address still
# lands here rather than 404ing on anybody who wrote it down.
aliases: ["/bg/"]
# Nested under params deliberately: `url` at the top level is one of Hugo's
# own front matter keys and would move the page to that address.
params:
  kicker: "3rd Annual"
  heading: "US Muon Collider<br>Collaboration Meeting"
  where: "Stanford, Dec. 13–16, 2026"
  url: "indico.muoncollider.us/e/usmcc2026"
  # The slideshow: the Photos button in the bar (and P while presenting)
  # crossfades through this shared Google Photos album in the open space under
  # the title. render/album.py reads it into site/data/album.json at every
  # build. Delete the line and the button disappears.
  album_url: "https://photos.google.com/share/AF1QipNsCvfX0Q-PAPwZZNIfpz97GNaJyPdNfwZYgFHXxZUj1EOzfeSzYZPn5aCfZl43JQ?key=UjhnSlJYSWsxTXcwNzVfWjRIUVloZnFQUHZEbTVR"
  # The code shown beside the slideshow, under the title: where it goes, the
  # line printed over it, and the line beneath. render/album.py remakes the
  # code (site/static/img/bg2-qr.svg) from qr_url.
  qr_url: "https://db.muoncollider.us/"
  qr_label: "db.muoncollider.us"
  qr_ask: "Join the USMCC!"
  # Music: the playlist and token are set once, in hugo.toml. Either can be
  # overridden here with music_playlist / music_token.
  # The room this is for: lights down, projector on.
  theme: dark
  # The nine hand-drawn lines of the VBF diagram, held still in the middle.
  # false leaves the page as the website's field and nothing else.
  diagram: true
# Unlinked: nothing on the site points here and it stays out of the sitemap.
# It is a screen to put up in the room, not a page of the site.
_build:
  list: never
  render: always
---
