---
title: "Presenter background — σμμ reunion"
layout: bg
# Nested under params deliberately: `url` at the top level is one of Hugo's
# own front matter keys and would move the page to that address.
params:
  # The reunion's own branding, the same set the Indico banner carries.
  theme: light
  lockup: true
  kicker: "USMCC Annual Meeting · Stanford"
  heading: "A Particle Physics<br>Alumni Reunion"
  tagline: "Cocktail hour × Research fair"
  where: "Sunday 13 December 2026 · 4:30–6:30 p.m."
  url: "hepalumni.muoncollider.us"
  # The image Space shows over the screen while presenting (and the Image
  # button in the bar toggles anywhere). Overwrite the file to change it --
  # any aspect ratio; it is fitted inside 80% of the frame. Delete the line
  # and the feature, the button and the key binding all disappear.
  slide: "img/bg1-slide.png"
  # Music: the playlist and token are set once, in hugo.toml. Either can be
  # overridden here with music_playlist / music_token.
  # The nine hand-drawn lines of the VBF diagram, arising out of the field.
  # false leaves the page as the website's field and nothing else.
  diagram: true
# Unlinked: nothing on the site points here and it stays out of the sitemap.
# It is a screen to put up in the room, not a page of the site.
_build:
  list: never
  render: always
---
