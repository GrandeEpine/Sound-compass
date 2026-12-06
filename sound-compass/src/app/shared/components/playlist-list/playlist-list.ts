import { Component, inject, input, OnInit, signal } from '@angular/core';
import { PlaylistCard } from '../cards/playlist-card/playlist-card';
import { Loading } from '../loading/loading';
import { PlaylistServices } from '../../../core/services/playlist-services/playlistServices';
import { SimplifiedPlaylist } from '@spotify/web-api-ts-sdk';
import {QueryParametersService} from '../../../core/services/query-parameters-service/query-parameters-service';


@Component({
  selector: 'app-playlist-list',
  imports: [PlaylistCard, Loading],
  templateUrl: './playlist-list.html',
  styleUrl: './playlist-list.css',
})
export class PlaylistList implements OnInit {
  private playlistService = inject(PlaylistServices);
  private queryParametersService = inject(QueryParametersService);

  n = input<number>(0); // 0 = affiche tout
  public isLoading = signal<boolean>(true);
  public playlists = signal<SimplifiedPlaylist[]>([]);
  public currentN = 3;
  private step = 3;
  public hasMore = signal<boolean>(false);
  public isLoadingMore = signal<boolean>(false);

   async ngOnInit() {
     const inputN = this.n();
     const routeN = Number(this.queryParametersService.get('n'));
     if ( isNaN(Number(routeN)) || Number(routeN) < 1) {
       if (inputN > 0 && ! isNaN(inputN)) {
         this.currentN = inputN;
       } else {
         this.currentN = 3;
       }
     } else {
        this.currentN = routeN;
     }

     this.step = this.currentN;
     this.isLoading.set(true);
     await this.fetchPlaylists();
     this.isLoading.set(false);
   }

   private async fetchPlaylists() {
     const result = await this.playlistService.getNFirstPlaylists(this.currentN);
     this.playlists.set(result);
     this.hasMore.set(result.length >= this.currentN);
   }

   /** Affiche `step` playlists supplémentaires. */
   async loadMore() {
     this.isLoadingMore.set(true);
     this.currentN += this.step;
     await this.fetchPlaylists();
     this.isLoadingMore.set(false);
   }
}
