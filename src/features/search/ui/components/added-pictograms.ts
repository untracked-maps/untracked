import townHalls from '@material-symbols/svg-400/rounded/account_balance.svg?raw';
import clothes from '@material-symbols/svg-400/rounded/apparel.svg?raw';
import bakeries from '@material-symbols/svg-400/rounded/bakery_dining.svg?raw';
import hotels from '@material-symbols/svg-400/rounded/bed.svg?raw';
import monuments from '@material-symbols/svg-400/rounded/castle.svg?raw';
import hairdressers from '@material-symbols/svg-400/rounded/content_cut.svg?raw';
import chocolate from '@material-symbols/svg-400/rounded/cookie.svg?raw';
import cashMachines from '@material-symbols/svg-400/rounded/credit_card.svg?raw';
import petShops from '@material-symbols/svg-400/rounded/cruelty_free.svg?raw';
import cemeteries from '@material-symbols/svg-400/rounded/deceased.svg?raw';
import bikes from '@material-symbols/svg-400/rounded/directions_bike.svg?raw';
import stationery from '@material-symbols/svg-400/rounded/edit.svg?raw';
import charging from '@material-symbols/svg-400/rounded/ev_station.svg?raw';
import opticians from '@material-symbols/svg-400/rounded/eyeglasses.svg?raw';
import gyms from '@material-symbols/svg-400/rounded/fitness_center.svg?raw';
import placesOfWorship from '@material-symbols/svg-400/rounded/folded_hands.svg?raw';
import diy from '@material-symbols/svg-400/rounded/hardware.svg?raw';
import iceCream from '@material-symbols/svg-400/rounded/icecream.svg?raw';
import butchers from '@material-symbols/svg-400/rounded/kebab_dining.svg?raw';
import escapeGames from '@material-symbols/svg-400/rounded/key.svg?raw';
import coworking from '@material-symbols/svg-400/rounded/laptop_mac.svg?raw';
import bars from '@material-symbols/svg-400/rounded/local_bar.svg?raw';
import florists from '@material-symbols/svg-400/rounded/local_florist.svg?raw';
import fuel from '@material-symbols/svg-400/rounded/local_gas_station.svg?raw';
import hospitals from '@material-symbols/svg-400/rounded/local_hospital.svg?raw';
import laundries from '@material-symbols/svg-400/rounded/local_laundry_service.svg?raw';
import libraries from '@material-symbols/svg-400/rounded/local_library.svg?raw';
import carParks from '@material-symbols/svg-400/rounded/local_parking.svg?raw';
import police from '@material-symbols/svg-400/rounded/local_police.svg?raw';
import fastFood from '@material-symbols/svg-400/rounded/lunch_dining.svg?raw';
import postOffices from '@material-symbols/svg-400/rounded/mail.svg?raw';
import bookshops from '@material-symbols/svg-400/rounded/menu_book.svg?raw';
import phones from '@material-symbols/svg-400/rounded/mobile.svg?raw';
import cinemas from '@material-symbols/svg-400/rounded/movie.svg?raw';
import museums from '@material-symbols/svg-400/rounded/museum.svg?raw';
import music from '@material-symbols/svg-400/rounded/music_note.svg?raw';
import newsagents from '@material-symbols/svg-400/rounded/newspaper.svg?raw';
import nightclubs from '@material-symbols/svg-400/rounded/nightlife.svg?raw';
import greengrocers from '@material-symbols/svg-400/rounded/nutrition.svg?raw';
import parks from '@material-symbols/svg-400/rounded/park.svg?raw';
import vets from '@material-symbols/svg-400/rounded/pets.svg?raw';
import playgrounds from '@material-symbols/svg-400/rounded/playground.svg?raw';
import swimmingPools from '@material-symbols/svg-400/rounded/pool.svg?raw';
import banks from '@material-symbols/svg-400/rounded/savings.svg?raw';
import markets from '@material-symbols/svg-400/rounded/shopping_basket.svg?raw';
import groceries from '@material-symbols/svg-400/rounded/shopping_cart.svg?raw';
import beauty from '@material-symbols/svg-400/rounded/spa.svg?raw';
import doctors from '@material-symbols/svg-400/rounded/stethoscope.svg?raw';
import delis from '@material-symbols/svg-400/rounded/takeout_dining.svg?raw';
import theatres from '@material-symbols/svg-400/rounded/theater_comedy.svg?raw';
import toys from '@material-symbols/svg-400/rounded/toys.svg?raw';
import drinkingWater from '@material-symbols/svg-400/rounded/water_full.svg?raw';
import toilets from '@material-symbols/svg-400/rounded/wc.svg?raw';
import wine from '@material-symbols/svg-400/rounded/wine_bar.svg?raw';
import type { RowKey } from '../../domain/categories';
import type { OriginalKey, Pictograms } from './original-pictograms';

const CHEESE =
  '<svg viewBox="0 -960 960 960"><path d="M80-544 592-820Q720-800 800-722 880-644 880-520V-160H80ZM160-480V-240H800V-480ZM280-560H796Q780-640 735-683 690-726 608-736ZM280-360A40 40 0 1 1 360-360 40 40 0 1 1 280-360ZM540-348A40 40 0 1 1 620-348 40 40 0 1 1 540-348Z"/></svg>';

const ADDED_PICTOGRAMS: Pictograms = {
  bars,
  'fast-food': fastFood,
  bakeries,
  'ice-cream': iceCream,
  chocolate,
  delis,
  nightclubs,
  groceries,
  markets,
  greengrocers,
  cheese: CHEESE,
  butchers,
  wine,
  clothes,
  bookshops,
  newsagents,
  florists,
  diy,
  phones,
  toys,
  stationery,
  music,
  'cash-machines': cashMachines,
  banks,
  'post-offices': postOffices,
  hairdressers,
  beauty,
  opticians,
  laundries,
  'town-halls': townHalls,
  police,
  coworking,
  doctors,
  hospitals,
  vets,
  'pet-shops': petShops,
  museums,
  monuments,
  cinemas,
  theatres,
  libraries,
  'places-of-worship': placesOfWorship,
  'escape-games': escapeGames,
  parks,
  playgrounds,
  gyms,
  'swimming-pools': swimmingPools,
  cemeteries,
  bikes,
  fuel,
  charging,
  'car-parks': carParks,
  toilets,
  'drinking-water': drinkingWater,
  hotels
} satisfies Record<Exclude<RowKey, OriginalKey>, string>;

export { ADDED_PICTOGRAMS };
