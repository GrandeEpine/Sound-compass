import { inject, Injectable } from '@angular/core';
import { Auth } from '../auth/auth';
import { Artist } from '@spotify/web-api-ts-sdk';
import { mapWithConcurrency, withRetry } from '../../utils/rate-limit';

@Injectable({
  providedIn: 'root',
})
export class ArtistServices {
  private auth: Auth = inject(Auth);
  private cache = new Map<string, Artist>();

  /**
   * Get a promise of an artist by their id.
   * @param id {string} the id of the artist.
   * @return {Promise<Artist>} a promise that resolves to the artist with the given id.
   */
  public async getArtistById(id: string): Promise<Artist> {
    const cached = this.cache.get(id);
    if (cached) {
      return cached;
    }
    const artist = await withRetry(() => this.auth.SDK.artists.get(id));
    this.cache.set(id, artist);
    return artist;
  }

  /**
   * Get several artists at once (Spotify allows 50 ids per request). Already known artists come from the in-memory cache.
   * @param ids {string[]} the ids of the artists (duplicates are ignored).
   * @param onProgress called after each batch with the number of artists resolved so far.
   * @return {Promise<Map<string, Artist>>} the artists indexed by id.
   */
  public async getArtistsByIds(
    ids: string[],
    onProgress?: (done: number, total: number) => void,
  ): Promise<Map<string, Artist>> {
    const uniqueIds = [...new Set(ids)];
    const missing = uniqueIds.filter((id) => !this.cache.has(id));
    const chunks: string[][] = [];
    for (let i = 0; i < missing.length; i += 50) {
      chunks.push(missing.slice(i, i + 50));
    }

    let done = uniqueIds.length - missing.length;
    onProgress?.(done, uniqueIds.length);

    await mapWithConcurrency(chunks, async (chunk) => {
      const artists = await withRetry(() => this.auth.SDK.artists.get(chunk));
      for (const artist of artists) {
        if (artist) {
          this.cache.set(artist.id, artist);
        }
      }
      done += chunk.length;
      onProgress?.(done, uniqueIds.length);
    });

    const result = new Map<string, Artist>();
    for (const id of uniqueIds) {
      const artist = this.cache.get(id);
      if (artist) {
        result.set(id, artist);
      }
    }
    return result;
  }
}
