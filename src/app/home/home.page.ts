import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule } from '@ionic/angular';
import { HttpClientModule } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { RadioService } from '../services/radio.service';
import { Station } from '../models/station.interface';
import { catchError } from 'rxjs/operators';
import { of } from 'rxjs';
import { addIcons } from 'ionicons';
import { radioOutline, playOutline, pauseOutline } from 'ionicons/icons';

interface CountryInfo {
  name: string;
  code: string;
  stationcount: number;
}

@Component({
  selector: 'app-home',
  templateUrl: 'home.page.html',
  styleUrls: ['home.page.scss'],
  standalone: true,
  imports: [
    IonicModule, 
    CommonModule,
    HttpClientModule,
    FormsModule
  ],
  providers: [RadioService]
})
export class HomePage implements OnInit {
  stations: Station[] = [];
  filteredStations: Station[] = [];
  countries: CountryInfo[] = [];
  selectedCountry: string = '';
  searchTerm: string = '';
  currentStation?: Station;
  audioPlayer: HTMLAudioElement = new Audio();
  isPlaying = false;
  error: string = '';
  isLoading = false;
  currentPage = 0;
  itemsPerPage = 30;
  
  // Player control properties
  volume: number = 100;
  isBuffering: boolean = false;
  metadata: string = '';
  isPlayerViewActive: boolean = false;
  likedStations: string[] = [];

  constructor(private radioService: RadioService) {
    addIcons({
      'radio': radioOutline,
      'play': playOutline,
      'pause': pauseOutline,
      'play-skip-back': 'play-skip-back-outline',
      'play-skip-forward': 'play-skip-forward-outline',
      'volume-high': 'volume-high-outline',
      'volume-low': 'volume-low-outline',
      'volume-mute': 'volume-mute-outline'
    });

    // Set up audio player event listeners
    this.audioPlayer.addEventListener('waiting', () => {
      this.isBuffering = true;
    });

    this.audioPlayer.addEventListener('playing', () => {
      this.isBuffering = false;
    });

    this.audioPlayer.addEventListener('volumechange', () => {
      this.volume = this.audioPlayer.volume * 100;
    });

    this.audioPlayer.addEventListener('error', (e) => {
      console.error('Audio player error:', e);
      this.error = 'Error playing station. Please try another station.';
      this.isPlaying = false;
      this.isBuffering = false;
    });

    // Add stalled and abort handlers
    this.audioPlayer.addEventListener('stalled', () => {
      console.log('Playback stalled. Attempting to resume...');
      this.isBuffering = true;
      if (this.audioPlayer.src) {
        this.audioPlayer.load();
        this.audioPlayer.play().catch(error => {
          console.error('Failed to resume after stall:', error);
        });
      }
    });

    this.audioPlayer.addEventListener('abort', () => {
      console.log('Playback aborted');
      this.isBuffering = false;
    });
  }

  ngOnInit() {
    this.loadCountries();
    this.loadStations();
    this.loadLikedStations();
  }

  loadLikedStations() {
    const liked = localStorage.getItem('liked_stations');
    if (liked) {
      this.likedStations = JSON.parse(liked);
    }
  }

  loadCountries() {
    this.radioService.getCountries().subscribe(
      (data) => {
        this.countries = data
          .filter(country => country.name && country.stationcount > 0)
          .sort((a, b) => a.name.localeCompare(b.name));
      }
    );
  }

  searchStations() {
    this.applySearchFilter();
  }

  applySearchFilter() {
    if (this.searchTerm) {
      const searchLower = this.searchTerm.toLowerCase();
      this.filteredStations = this.stations.filter(station => 
        station.name.toLowerCase().includes(searchLower) ||
        station.tags.toLowerCase().includes(searchLower)
      );
    } else {
      this.filteredStations = this.stations;
    }
  }

  // Audio player utility methods
  private async tryPlayAudio(): Promise<void> {
    try {
      await this.audioPlayer.play();
    } catch (error) {
      console.error('Audio play error:', error);
      throw error;
    }
  }

  private stopAudio(): void {
    this.audioPlayer.pause();
    this.audioPlayer.currentTime = 0;
  }

  setVolume(event: any) {
    const volume = event.detail.value;
    this.audioPlayer.volume = volume / 100;
  }

  toggleMute() {
    if (this.audioPlayer.volume > 0) {
      this.audioPlayer.volume = 0;
    } else {
      this.audioPlayer.volume = this.volume / 100;
    }
  }

  hidePlayerView() {
    this.isPlayerViewActive = false;
  }

  playNextStation() {
    if (!this.currentStation) {
      return;
    }
    const currentIndex = this.filteredStations.findIndex(s => s.stationuuid === this.currentStation!.stationuuid);
    if (currentIndex > -1) {
      const nextIndex = (currentIndex + 1) % this.filteredStations.length;
      this.playStation(this.filteredStations[nextIndex]);
    }
  }

  playPreviousStation() {
    if (!this.currentStation) {
      return;
    }
    const currentIndex = this.filteredStations.findIndex(s => s.stationuuid === this.currentStation!.stationuuid);
    if (currentIndex > -1) {
      const prevIndex = (currentIndex - 1 + this.filteredStations.length) % this.filteredStations.length;
      this.playStation(this.filteredStations[prevIndex]);
    }
  }

  isLiked(station: Station): boolean {
    if (!station) {
      return false;
    }
    return this.likedStations.includes(station.stationuuid);
  }

  toggleLike(station: Station) {
    if (!station) {
      return;
    }
    const stationId = station.stationuuid;
    const index = this.likedStations.indexOf(stationId);

    if (index > -1) {
      this.likedStations.splice(index, 1);
    } else {
      this.likedStations.push(stationId);
    }

    localStorage.setItem('liked_stations', JSON.stringify(this.likedStations));
  }

  totalStations: number = 0;
  noMoreStations: boolean = false;

  filterByCountry() {
    this.currentPage = 0;
    this.stations = [];
    this.filteredStations = [];
    this.noMoreStations = false;
    this.totalStations = 0;
    
    // Get total stations for the selected country
    if (this.selectedCountry) {
      this.radioService.getStationCount(this.selectedCountry).subscribe(
        count => this.totalStations = count
      );
    }
    
    this.loadStations();
    this.searchTerm = '';
  }

  loadStations(event?: any) {
    if (!this.isLoading && !this.noMoreStations) {
      this.isLoading = true;
      
      this.radioService.getStations(
        this.itemsPerPage, 
        this.currentPage * this.itemsPerPage,
        this.selectedCountry
      ).pipe(
        catchError(error => {
          console.error('Error loading stations:', error);
          this.error = 'Failed to load stations';
          if (event) {
            event.target.complete();
            event.target.disabled = true;
          }
          return of([]);
        })
      ).subscribe(data => {
        if (data.length === 0) {
          this.noMoreStations = true;
          if (event) {
            event.target.complete();
            event.target.disabled = true;
          }
        } else {
          if (this.currentPage === 0) {
            this.stations = data;
          } else {
            this.stations = [...this.stations, ...data];
          }
          
          // Check if we've loaded all stations
          if (this.totalStations > 0 && this.stations.length >= this.totalStations) {
            this.noMoreStations = true;
            if (event) {
              event.target.complete();
              event.target.disabled = true;
            }
          }
          
          this.filteredStations = this.stations;
          this.applySearchFilter();
          this.currentPage++;
        }
        
        this.isLoading = false;
        if (event && !this.noMoreStations) {
          event.target.complete();
        }
      });
    } else if (event) {
      event.target.complete();
    }
  }

  async playStation(station: Station) {
    try {
      // If clicking the same station (to play/pause)
      if (this.currentStation?.stationuuid === station.stationuuid) {
        if (this.isPlaying) {
          this.audioPlayer.pause();
          this.isPlaying = false;
        } else {
          await this.audioPlayer.play();
          this.isPlaying = true;
        }
        // If the user is in the list view and hits play on a paused station, take them to the player
        if (!this.isPlayerViewActive) {
            this.isPlayerViewActive = true;
        }
        return;
      }

      // Playing a new station from the list
      this.error = '';
      this.isPlaying = false;
      
      this.audioPlayer.pause();
      this.audioPlayer.currentTime = 0;

      this.audioPlayer.src = station.url_resolved;
      
      try {
        await this.audioPlayer.load();
        await this.audioPlayer.play();
        this.currentStation = station;
        this.isPlaying = true;
        this.isPlayerViewActive = true; // Show the player view for the new station
      } catch (error) {
        console.error('Playback error:', error);
        this.error = 'Failed to play station. Please try another station.';
        this.isPlaying = false;
        this.isPlayerViewActive = false; // Don't show player if it failed
      }
    } catch (error) {
      console.error('Playback error:', error);
      this.error = 'Failed to play station';
      this.isPlaying = false;
      this.isPlayerViewActive = false; // Don't show player if it failed
    }
  }
}
