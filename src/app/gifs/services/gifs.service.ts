import { HttpClient } from '@angular/common/http';
import { computed, effect, inject, Injectable, signal } from '@angular/core';
import { environment } from '@environments/environment';
import { GiphyResponse } from '../interfaces/giphy.interfaces';
import { GifMapper } from '../mapper/gif.mapper';
import { Gif } from '../interfaces/gif.interface';
import { map, Observable, tap } from 'rxjs';


const GIF_KEY = 'gifs';

const loadFromLocalStorage = () => {
  const gifsFromLocalStorage = localStorage.getItem(GIF_KEY) ?? '[]'; //Record<string, gifs[]>
  const gifs = JSON.parse( gifsFromLocalStorage );
  return gifs;
};

// {
//   'goku': [gif1, gif2, gif3],
//   'saitama': [gif1, gif2, gif3],
//   'dragon ball': [gif1, gif2, gif3],
// }

// Record<string, Gif[]>

@Injectable({providedIn: 'root'})
export class GifService {

  private http = inject(HttpClient);

  trendingGifs = signal<Gif[]>([]);
  trendingGifsLoading = signal(false);
  private trendingPage = signal(0);

  //[gif, gif, gif], [gif, gif, gif], ...

  trendingGifGroup = computed<Gif[][]>(() => {
    const groups = [];
    for ( let i = 0; i < this.trendingGifs().length; i += 3 ) {
      groups.push (this.trendingGifs().slice(i, i + 3));
    }
    console.log(groups);
    return groups; // [ [g1,g2,g3], [g4,g5,g6] ]

  })

  searchHistory = signal<Record<string, Gif[]>>(loadFromLocalStorage());
  searchHistoryKeys = computed(() => Object.keys(this.searchHistory()));

  constructor(){
    this.loadTrendingGifs();
  }

  saveGifsToLocalStorage = effect(() => {
    const historyString = JSON.stringify(this.searchHistory());
    localStorage.setItem('gifs', historyString);
  });



 loadTrendingGifs() {
  if (this.trendingGifsLoading()) return;
  this.trendingGifsLoading.set(true);
  const nextOffset = this.trendingPage() * 20;

  this.http.get<GiphyResponse>(`${environment.giphyUrl}/gifs/trending`, {
    params: {
      api_key: environment.giphyApiKey,
      limit: 20,
      offset: nextOffset,
    },
  })
  .subscribe(resp => {
    const gifs = GifMapper.mapGiphyItemToGifArray(resp.data);

    this.trendingGifs.update(current => [...current, ...gifs])
    //  aquí avanzas la página PARA LA SIGUIENTE llamada
    this.trendingPage.update(p => p + 1);
    this.trendingGifsLoading.set(false);

    });
  }

  searchGifs(query:string): Observable<Gif[]> {
      return this.http
      .get<GiphyResponse>(`${ environment.giphyUrl }/gifs/search`, {
      params:{
        api_key: environment.giphyApiKey,
        limit: 20,
        q: query,
      },
    })
    .pipe(
      map ( ({ data }) => data ),
      map ( (items) => GifMapper.mapGiphyItemToGifArray(items)),

      //TODO Historial
      tap((items) => {
        this.searchHistory.update((history) => ({
          ...history,
          [query.toLowerCase()]: items,
        }));
      })
    );

    // .subscribe( (resp) => {

    //   const gifs = GifMapper.mapGiphyItemToGifArray(resp.data);

    //   console.log({ search: gifs });

    // });
  }

  getHistoryGifs( query: string ): Gif[] {
    return this.searchHistory() [ query ] ?? [];
  }

}
