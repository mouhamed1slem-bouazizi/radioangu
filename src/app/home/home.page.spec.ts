import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HomePage } from './home.page';
import { IonicModule } from '@ionic/angular';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { RadioService } from '../services/radio.service';
import { of } from 'rxjs';
import { Station } from '../models/station.interface';

describe('HomePage', () => {
  let component: HomePage;
  let fixture: ComponentFixture<HomePage>;
  let radioServiceSpy: jasmine.SpyObj<RadioService>;

  const mockStations: Station[] = [
    { changeuuid: '1', stationuuid: '1', name: 'Station 1', url: 'url1', url_resolved: 'url1', homepage: '', favicon: '', tags: 'a', country: 'c', countrycode: 'c', language: '', votes: 0, codec: '', bitrate: 0, lastcheckok: 1, lastchecktime: '', clickcount: 0, clicktrend: 0 },
    { changeuuid: '2', stationuuid: '2', name: 'Station 2', url: 'url2', url_resolved: 'url2', homepage: '', favicon: '', tags: 'b', country: 'c', countrycode: 'c', language: '', votes: 0, codec: '', bitrate: 0, lastcheckok: 1, lastchecktime: '', clickcount: 0, clicktrend: 0 },
    { changeuuid: '3', stationuuid: '3', name: 'Station 3', url: 'url3', url_resolved: 'url3', homepage: '', favicon: '', tags: 'c', country: 'c', countrycode: 'c', language: '', votes: 0, codec: '', bitrate: 0, lastcheckok: 1, lastchecktime: '', clickcount: 0, clicktrend: 0 },
  ];

  beforeEach(async () => {
    const spy = jasmine.createSpyObj('RadioService', ['getStations', 'getCountries', 'getStationCount']);
    spy.getStations.and.returnValue(of(mockStations));
    spy.getCountries.and.returnValue(of([]));
    spy.getStationCount.and.returnValue(of(mockStations.length));

    await TestBed.configureTestingModule({
      imports: [HomePage, IonicModule.forRoot(), HttpClientTestingModule],
      providers: [
        { provide: RadioService, useValue: spy }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(HomePage);
    component = fixture.componentInstance;
    radioServiceSpy = TestBed.inject(RadioService) as jasmine.SpyObj<RadioService>;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should show player view when a station is played', async () => {
    expect(component.isPlayerViewActive).toBe(false);
    const stationToPlay = mockStations[0];
    await component.playStation(stationToPlay);
    expect(component.isPlayerViewActive).toBe(true);
  });

  it('should hide player view', () => {
    component.isPlayerViewActive = true;
    component.hidePlayerView();
    expect(component.isPlayerViewActive).toBe(false);
  });

  it('should play the next station and wrap around', async () => {
    component.filteredStations = mockStations;
    await component.playStation(mockStations[0]); // Start with the first station

    const playStationSpy = spyOn(component, 'playStation').and.callThrough();

    component.playNextStation();
    expect(playStationSpy).toHaveBeenCalledWith(mockStations[1]);

    component.currentStation = mockStations[2]; // Manually set to last station
    component.playNextStation();
    expect(playStationSpy).toHaveBeenCalledWith(mockStations[0]); // Should wrap to first
  });

  it('should play the previous station and wrap around', async () => {
    component.filteredStations = mockStations;
    await component.playStation(mockStations[1]); // Start with the second station

    const playStationSpy = spyOn(component, 'playStation').and.callThrough();

    component.playPreviousStation();
    expect(playStationSpy).toHaveBeenCalledWith(mockStations[0]);

    component.currentStation = mockStations[0]; // Manually set to first station
    component.playPreviousStation();
    expect(playStationSpy).toHaveBeenCalledWith(mockStations[2]); // Should wrap to last
  });

  it('should toggle like status and update local storage', () => {
    const station = mockStations[0];
    localStorage.removeItem('liked_stations');

    // Like a station
    component.toggleLike(station);
    expect(component.isLiked(station)).toBe(true);
    expect(localStorage.getItem('liked_stations')).toContain(station.stationuuid);

    // Unlike a station
    component.toggleLike(station);
    expect(component.isLiked(station)).toBe(false);
    expect(localStorage.getItem('liked_stations')).not.toContain(station.stationuuid);
  });
});
