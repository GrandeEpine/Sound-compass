import {inject, Injectable, signal} from '@angular/core';
import { Artist, Track, Tracks } from '@spotify/web-api-ts-sdk';
import { ArtistServices } from '../artist-services/artist-services';
import { Genre } from '../../models/genre';
import { TrackServices } from '../track-services/track-services';

@Injectable({
  providedIn: 'root',
})
export class GenreServices {
  private artistServices: ArtistServices = inject(ArtistServices);
  private trackService = inject(TrackServices);
  public status = signal<string>('')

  public genresOfArtist(artist: Artist): string[] {
    const genres = artist.genres ?? [];
    if (genres.length === 0) {
      return ['Other'];
    }
    return genres;
  }

  /**
   * Get the genres of an artist by their id.
   * @param artistId {string} the id of the artist.
   * @return {Promise<Genre[]>} A promise of the genres of the artist.
   */
  public async genresOfArtistById(artistId: string): Promise<Genre[]> {
    const artist: Artist = await this.artistServices.getArtistById(artistId);
    return this.genresOfArtist(artist).map(
      (genreName: string) => new Genre(genreName, new Set(), new Set<Artist>([artist])),
    );
  }

  public async getGenresFromPlaylist(playlistId: string){
    const tracks = await this.trackService.getTracksFromPlaylist(playlistId);
    const genres = new Map<string, Genre>();

    // 1. Collect every distinct artist id, then fetch them in batches of 50.
    const artistIds: string[] = [];
    for (const track of tracks) {
      for (const simplifiedArtist of track.artists ?? []) {
        if (simplifiedArtist.id) {
          artistIds.push(simplifiedArtist.id);
        }
      }
    }
    this.status.set("Collecting genres.");
    const artists = await this.artistServices.getArtistsByIds(artistIds, (done, total) =>
      this.status.set(`Collecting artists: ${done}/${total}`),
    );

    // 2. Build the genres without any further network call.
    for (const track of tracks) {
      if (!track.artists || track.artists.length === 0) {
        console.error(`Track ${track.name} has no artists associated with it.`);
        continue;
      }
      for (const simplifiedArtist of track.artists) {
        const artist = simplifiedArtist.id ? artists.get(simplifiedArtist.id) : undefined;
        if (!artist) {
          console.error(`Artist ${simplifiedArtist.name} could not be loaded for track ${track.name}`);
          continue;
        }
        for (const genreName of this.genresOfArtist(artist)) {
          const key = genreName.toLowerCase();
          let genre = genres.get(key);
          if (!genre) {
            genre = new Genre(genreName, new Set<Track>(), new Set<Artist>());
            genres.set(key, genre);
          }
          genre.addArtist(artist);
          genre.addTrack(track);
        }
      }
    }
    this.status.set("");
    return genres;
  }
}
