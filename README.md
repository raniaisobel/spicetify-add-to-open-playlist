# Add to Open Playlist

A [Spicetify](https://spicetify.app) extension that adds a button beside the plus button in Spotify's now-playing bar. Click it to add the current song to the end of the playlist you have open, and to your Liked Songs.

![The button in the now-playing bar](preview.png)

## How it works

- "Open" means the playlist page you're looking at, not the playlist the song is playing from.
- Hover over the button to see which playlist it will add to.
- The button is dimmed when no playlist is open, or when you can't edit the one that is.
- If the song is already in the playlist, you get a warning. Click again within 5 seconds to add it anyway.
- Podcast episodes and local files are added to the playlist but not to Liked Songs.

## Install

**Marketplace:** open the Extensions tab in [Spicetify Marketplace](https://github.com/spicetify/marketplace), sort by **Newest**, then look for "Add to Open Playlist". Marketplace search only covers extensions that have already loaded, so if it doesn't come up, scroll down to load more or use the manual install below.

**Manual:** download `addToOpenPlaylist.js` into your Spicetify `Extensions` folder (`~/.config/spicetify/Extensions` on macOS and Linux, `%appdata%\spicetify\Extensions` on Windows), then run:

```bash
spicetify config extensions addToOpenPlaylist.js
spicetify apply
```

## Turn off auto-like

By default, the button also adds the song to your Liked Songs. To stop that:

1. If you installed from Marketplace, remove the extension there first. Marketplace copies can't be edited.
2. Follow the manual install steps above.
3. Open `addToOpenPlaylist.js` in a text editor and change `const ALSO_LIKE = true;` to `const ALSO_LIKE = false;`.
4. Run `spicetify apply`.

## Add songs to the top instead

In the same file, change `const ADD_TO = "end";` to `const ADD_TO = "start";`, then run `spicetify apply`. This also needs a manual install.

## Licence

[MIT](LICENSE)
