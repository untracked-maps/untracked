import townHalls from '@material-symbols/svg-400/rounded/account_balance-fill.svg?raw';
import clothes from '@material-symbols/svg-400/rounded/apparel-fill.svg?raw';
import bakeries from '@material-symbols/svg-400/rounded/bakery_dining-fill.svg?raw';
import hotels from '@material-symbols/svg-400/rounded/bed-fill.svg?raw';
import phones from '@material-symbols/svg-400/rounded/call-fill.svg?raw';
import monuments from '@material-symbols/svg-400/rounded/castle-fill.svg?raw';
import hairdressers from '@material-symbols/svg-400/rounded/content_cut-fill.svg?raw';
import chocolate from '@material-symbols/svg-400/rounded/cookie-fill.svg?raw';
import cashMachines from '@material-symbols/svg-400/rounded/credit_card-fill.svg?raw';
import cemeteries from '@material-symbols/svg-400/rounded/deceased-fill.svg?raw';
import stationery from '@material-symbols/svg-400/rounded/edit-fill.svg?raw';
import charging from '@material-symbols/svg-400/rounded/ev_station-fill.svg?raw';
import gyms from '@material-symbols/svg-400/rounded/exercise-fill.svg?raw';
import opticians from '@material-symbols/svg-400/rounded/eyeglasses-fill.svg?raw';
import placesOfWorship from '@material-symbols/svg-400/rounded/folded_hands-fill.svg?raw';
import diy from '@material-symbols/svg-400/rounded/hardware-fill.svg?raw';
import iceCream from '@material-symbols/svg-400/rounded/icecream-fill.svg?raw';
import butchers from '@material-symbols/svg-400/rounded/kebab_dining-fill.svg?raw';
import escapeGames from '@material-symbols/svg-400/rounded/key-fill.svg?raw';
import music from '@material-symbols/svg-400/rounded/library_music-fill.svg?raw';
import bars from '@material-symbols/svg-400/rounded/local_bar-fill.svg?raw';
import florists from '@material-symbols/svg-400/rounded/local_florist-fill.svg?raw';
import fuel from '@material-symbols/svg-400/rounded/local_gas_station-fill.svg?raw';
import hospitals from '@material-symbols/svg-400/rounded/local_hospital-fill.svg?raw';
import laundries from '@material-symbols/svg-400/rounded/local_laundry_service-fill.svg?raw';
import libraries from '@material-symbols/svg-400/rounded/local_library-fill.svg?raw';
import carParks from '@material-symbols/svg-400/rounded/local_parking-fill.svg?raw';
import police from '@material-symbols/svg-400/rounded/local_police-fill.svg?raw';
import fastFood from '@material-symbols/svg-400/rounded/lunch_dining-fill.svg?raw';
import postOffices from '@material-symbols/svg-400/rounded/mail-fill.svg?raw';
import doctors from '@material-symbols/svg-400/rounded/medical_services-fill.svg?raw';
import bookshops from '@material-symbols/svg-400/rounded/menu_book-fill.svg?raw';
import cinemas from '@material-symbols/svg-400/rounded/movie-fill.svg?raw';
import museums from '@material-symbols/svg-400/rounded/museum-fill.svg?raw';
import newsagents from '@material-symbols/svg-400/rounded/newsmode-fill.svg?raw';
import nightclubs from '@material-symbols/svg-400/rounded/nightlife-fill.svg?raw';
import greengrocers from '@material-symbols/svg-400/rounded/nutrition-fill.svg?raw';
import parks from '@material-symbols/svg-400/rounded/park-fill.svg?raw';
import bikes from '@material-symbols/svg-400/rounded/pedal_bike-fill.svg?raw';
import petShops from '@material-symbols/svg-400/rounded/pet_supplies-fill.svg?raw';
import vets from '@material-symbols/svg-400/rounded/pets-fill.svg?raw';
import playgrounds from '@material-symbols/svg-400/rounded/playground-fill.svg?raw';
import swimmingPools from '@material-symbols/svg-400/rounded/pool-fill.svg?raw';
import banks from '@material-symbols/svg-400/rounded/savings-fill.svg?raw';
import markets from '@material-symbols/svg-400/rounded/shopping_basket-fill.svg?raw';
import groceries from '@material-symbols/svg-400/rounded/shopping_cart-fill.svg?raw';
import beauty from '@material-symbols/svg-400/rounded/spa-fill.svg?raw';
import delis from '@material-symbols/svg-400/rounded/takeout_dining-fill.svg?raw';
import theatres from '@material-symbols/svg-400/rounded/theater_comedy-fill.svg?raw';
import toys from '@material-symbols/svg-400/rounded/toys-fill.svg?raw';
import drinkingWater from '@material-symbols/svg-400/rounded/water_full-fill.svg?raw';
import toilets from '@material-symbols/svg-400/rounded/wc-fill.svg?raw';
import wine from '@material-symbols/svg-400/rounded/wine_bar-fill.svg?raw';
import coworking from '@material-symbols/svg-400/rounded/work-fill.svg?raw';
import type { RowKey } from '../../domain/categories';
import type { OriginalKey, Pictogram, Pictograms } from './original-pictograms';

const CHEESE =
  '<svg viewBox="0 -960 960 960"><path d="M80-544 592-820Q720-800 800-722 880-644 880-560H80ZM80-480H880V-160H80ZM280-360A40 40 0 1 0 360-360 40 40 0 1 0 280-360ZM540-280A40 40 0 1 0 620-280 40 40 0 1 0 540-280Z"/></svg>';

const ADDED_PICTOGRAMS: Pictograms = {
  bars: { svg: bars, scale: 1.05, thickening: 41 },
  'fast-food': { svg: fastFood, scale: 0.97 },
  bakeries: { svg: bakeries, scale: 1.08, thickening: 29 },
  'ice-cream': { svg: iceCream, scale: 0.99, thickening: 4 },
  chocolate: { svg: chocolate, scale: 0.92 },
  delis: { svg: delis, scale: 1.03, thickening: 2 },
  nightclubs: { svg: nightclubs, scale: 1.06, thickening: 43 },
  groceries: { svg: groceries, scale: 0.99, thickening: 17 },
  markets: { svg: markets, scale: 0.92 },
  greengrocers: { svg: greengrocers, scale: 1.09, thickening: 13 },
  cheese: { svg: CHEESE, scale: 1 },
  butchers: { svg: butchers, scale: 0.97 },
  wine: { svg: wine, scale: 1.18, thickening: 42 },
  clothes: { svg: clothes, scale: 0.96 },
  bookshops: { svg: bookshops, scale: 0.98 },
  newsagents: { svg: newsagents, scale: 0.91 },
  florists: { svg: florists, scale: 1, thickening: 2 },
  diy: { svg: diy, scale: 1.09, thickening: 27 },
  phones: { svg: phones, scale: 1.1, thickening: 80 },
  toys: { svg: toys, scale: 1.02, thickening: 7 },
  stationery: { svg: stationery, scale: 1.12, thickening: 44 },
  music: { svg: music, scale: 0.89 },
  'cash-machines': { svg: cashMachines, scale: 0.97 },
  banks: { svg: banks, scale: 0.92 },
  'post-offices': { svg: postOffices, scale: 0.95 },
  hairdressers: { svg: hairdressers, scale: 0.99, thickening: 35 },
  beauty: { svg: beauty, scale: 0.99, thickening: 12 },
  opticians: { svg: opticians, scale: 1.02, thickening: 44 },
  laundries: { svg: laundries, scale: 0.98 },
  'town-halls': { svg: townHalls, scale: 0.98, thickening: 26 },
  police: { svg: police, scale: 1.01 },
  coworking: { svg: coworking, scale: 0.89 },
  doctors: { svg: doctors, scale: 0.88 },
  hospitals: { svg: hospitals, scale: 0.95 },
  vets: { svg: vets, scale: 0.99, thickening: 9 },
  'pet-shops': { svg: petShops, scale: 1, thickening: 17 },
  museums: { svg: museums, scale: 0.93 },
  monuments: { svg: monuments, scale: 0.9 },
  cinemas: { svg: cinemas, scale: 0.95 },
  theatres: { svg: theatres, scale: 0.93 },
  libraries: { svg: libraries, scale: 0.96 },
  'places-of-worship': { svg: placesOfWorship, scale: 0.92 },
  'escape-games': { svg: escapeGames, scale: 1.04, thickening: 39 },
  parks: { svg: parks, scale: 1.05, thickening: 20 },
  playgrounds: { svg: playgrounds, scale: 0.96, thickening: 8 },
  gyms: { svg: gyms, scale: 0.98, thickening: 1 },
  'swimming-pools': { svg: swimmingPools, scale: 1, thickening: 41 },
  cemeteries: { svg: cemeteries, scale: 1.07, thickening: 6 },
  bikes: { svg: bikes, scale: 0.97, thickening: 10 },
  fuel: { svg: fuel, scale: 1.05, thickening: 11 },
  charging: { svg: charging, scale: 1.03, thickening: 16 },
  'car-parks': { svg: carParks, scale: 1.16, thickening: 40 },
  toilets: { svg: toilets, scale: 1.03, thickening: 22 },
  'drinking-water': { svg: drinkingWater, scale: 0.96 },
  hotels: { svg: hotels, scale: 1.08, thickening: 11 }
} satisfies Record<Exclude<RowKey, OriginalKey>, Pictogram>;

export { ADDED_PICTOGRAMS };
