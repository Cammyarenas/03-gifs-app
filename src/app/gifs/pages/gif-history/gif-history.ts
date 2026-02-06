import { Component, computed, inject } from '@angular/core';
import { ActivatedRoute, Params } from '@angular/router';
import { combineLatest, map, Observable } from 'rxjs';
import { toSignal } from '@angular/core/rxjs-interop';
import { Gif } from '../../interfaces/gif.interface';
import { GifService } from '../../services/gifs.service';
import { GifList } from "../../components/gif-list/gif-list";

@Component({
  selector: 'app-gif-history',
  imports: [GifList],
  templateUrl: './gif-history.html',

})
export  default class GifHistory {

  GifService = inject(GifService)


  query = toSignal(inject(ActivatedRoute).params.pipe(map(params => params['query']))
);

  gifsByKey = computed(() =>{
    return this.GifService.getHistoryGifs(this.query())

  })
  }
