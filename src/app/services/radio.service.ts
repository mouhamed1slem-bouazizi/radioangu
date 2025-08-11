import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { Station } from '../models/station.interface';

@Injectable({
  providedIn: 'root'
})
export class RadioService {
  private readonly API_URL = 'https://de1.api.radio-browser.info/json/stations';

  constructor(private http: HttpClient) { }

  getStationCount(country?: string): Observable<number> {
    if (country && country !== '') {
      return this.http.get<any[]>(`${this.API_URL}/bycountrycodeexact/${country}`)
        .pipe(map(stations => stations.length));
    }
    return this.http.get<any[]>(this.API_URL).pipe(map(stations => stations.length));
  }

  getStations(limit: number = 30, offset: number = 0, country?: string): Observable<Station[]> {
    let params = new HttpParams()
      .set('limit', limit.toString())
      .set('offset', offset.toString())
      .set('hidebroken', 'true')
      .set('order', 'clickcount')
      .set('reverse', 'true');

    if (country && country !== '') {
      // Extract just the country code without additional text
      const countryCode = country.split(' ')[0];
      return this.http.get<Station[]>(`${this.API_URL}/bycountrycodeexact/${countryCode}`, { params });
    }

    return this.http.get<Station[]>(`${this.API_URL}`, { params });
  }

  getCountries(): Observable<CountryInfo[]> {
    return this.http.get<any[]>('https://de1.api.radio-browser.info/json/countries').pipe(
      map(countries => countries
        .filter(country => country.name && country.stationcount > 0)
        .map(country => ({
          name: country.name,
          code: country.iso_3166_1,
          stationcount: country.stationcount
        }))
        .sort((a, b) => a.name.localeCompare(b.name))
      )
    );
  }
}

interface CountryInfo {
  name: string;
  code: string;
  stationcount: number;
}