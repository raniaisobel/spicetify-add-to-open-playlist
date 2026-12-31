// NAME: Add to Open Playlist
// AUTHOR: raniaisobel
// DESCRIPTION: Adds a button beside the now-playing plus button that puts the current song in the playlist you have open and in Liked Songs.

/// <reference path="../globals.d.ts" />

(function addToOpenPlaylist() {
  const { Player, Platform, Playbar } = Spicetify;
  if (!Player?.data || !Playbar?.Widget || !Platform?.PlaylistAPI || !Platform?.History || !Spicetify.showNotification) {
    setTimeout(addToOpenPlaylist, 300);
    return;
  }

  // Set to "start" to put new songs at the top of the playlist instead.
  const ADD_TO = "end";
  // Set to false to stop also saving the song to Liked Songs.
  const ALSO_LIKE = true;
  // After a duplicate warning, a second click within this time adds the song anyway.
  const CONFIRM_MS = 5000;

  const ICON = `<svg height="16" width="16" viewBox="0 0 16 16" fill="currentColor"><path d="M1 2.5h14V4H1zM1 7h8v1.5H1zM1 11.5h6V13H1zM11.25 7.5h1.5v2.75h2.75v1.5h-2.75v2.75h-1.5v-2.75H8.5v-1.5h2.75z"/></svg>`;

  let openPlaylist = null; // { uri, name, editable }
  let pendingDuplicate = null; // { key, expires }
  let busy = false;

  const widget = new Playbar.Widget("Add to open playlist", ICON, addCurrentSong);

  function openPlaylistUri() {
    const match = Platform.History.location?.pathname?.match(/^\/playlist\/([A-Za-z0-9]+)/);
    return match ? `spotify:playlist:${match[1]}` : null;
  }

  function currentSong() {
    const item = Player.data?.item;
    return /^spotify:(track|episode|local):/.test(item?.uri ?? "") ? item : null;
  }

  function render() {
    const ready = Boolean(openPlaylist?.editable && currentSong());
    // Dimmed, not disabled: a disabled button can't show its tooltip or explain itself.
    widget.element.style.opacity = ready ? "" : "0.3";

    if (!openPlaylist) widget.label = "Open a playlist to add this song to it";
    else if (!openPlaylist.editable) widget.label = `You can't add songs to ${openPlaylist.name}`;
    else widget.label = `Add to ${openPlaylist.name}`;
    widget.element.setAttribute("aria-label", widget.label);
  }

  async function loadPlaylist(uri) {
    try {
      const meta = await Platform.PlaylistAPI.getMetadata(uri);
      return {
        uri,
        name: meta.name || "this playlist",
        editable: Boolean(meta.canAdd || meta.isOwnedBySelf || meta.isCollaborative),
      };
    } catch (error) {
      // Let the click try anyway; Spotify rejects it if it isn't allowed.
      console.warn("[addToOpenPlaylist] Couldn't read playlist details", error);
      return { uri, name: "this playlist", editable: true };
    }
  }

  async function onNavigate() {
    const uri = openPlaylistUri();
    if (openPlaylist?.uri !== uri) openPlaylist = null;
    render();
    if (!uri) return;

    const loaded = await loadPlaylist(uri);
    // Ignore the answer if another page was opened in the meantime.
    if (openPlaylistUri() !== uri) return;
    openPlaylist = loaded;
    render();
  }

  async function isInPlaylist(playlistUri, songUri) {
    try {
      const { items } = await Platform.PlaylistAPI.getContents(playlistUri, { limit: 9999999 });
      return items.some((item) => item.uri === songUri);
    } catch (error) {
      console.warn("[addToOpenPlaylist] Couldn't check for duplicates", error);
      return false;
    }
  }

  // Returns "liked", "already", "failed" or "skipped".
  async function likeSong(songUri) {
    // Podcast episodes and local files don't belong in Liked Songs.
    if (!ALSO_LIKE || !songUri.startsWith("spotify:track:")) return "skipped";
    try {
      const [liked] = await Platform.LibraryAPI.contains(songUri);
      if (liked) return "already";
      await Platform.LibraryAPI.add({ uris: [songUri] });
      return "liked";
    } catch (error) {
      console.error("[addToOpenPlaylist] Couldn't add to Liked Songs", error);
      return "failed";
    }
  }

  async function addCurrentSong() {
    if (busy) return;
    // Fix both now, so skipping or navigating mid-request can't change them.
    const song = currentSong();
    const uri = openPlaylistUri();

    if (!uri) return Spicetify.showNotification("Open a playlist first");
    if (!song) return Spicetify.showNotification("Nothing playing that can be added");

    busy = true;
    try {
      const playlist = openPlaylist?.uri === uri ? openPlaylist : await loadPlaylist(uri);
      if (!playlist.editable) {
        Spicetify.showNotification(`You can't add songs to ${playlist.name}`, true);
        return;
      }

      const title = song.name || song.metadata?.title || "Song";
      const key = `${uri}|${song.uri}`;
      const confirmed = pendingDuplicate?.key === key && Date.now() < pendingDuplicate.expires;
      pendingDuplicate = null;

      if (!confirmed && (await isInPlaylist(uri, song.uri))) {
        const like = await likeSong(song.uri);
        const likeNote = like === "failed" ? " Couldn't add it to Liked Songs." : "";
        Spicetify.showNotification(`${title} is already in ${playlist.name}.${likeNote} Click again to add it to the playlist anyway.`, like === "failed");
        pendingDuplicate = { key, expires: Date.now() + CONFIRM_MS };
        return;
      }

      await Platform.PlaylistAPI.add(uri, [song.uri], ADD_TO === "start" ? { before: "start" } : { after: "end" });
      // Spotify shows its own "Added to..." messages, so only report problems here.
      if ((await likeSong(song.uri)) === "failed") {
        Spicetify.showNotification(`Couldn't add ${title} to Liked Songs`, true);
      }
    } catch (error) {
      console.error("[addToOpenPlaylist] Add failed", error);
      Spicetify.showNotification("Couldn't add the song to this playlist", true);
    } finally {
      busy = false;
    }
  }

  Platform.History.listen(onNavigate);
  Player.addEventListener("songchange", render);
  onNavigate();
})();
