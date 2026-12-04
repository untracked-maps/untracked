import { m } from '#i18n/messages';
import { type CategoryChoice, nameGivenIn, type RowKey } from '../../domain/categories';

const CATEGORY_NAMES: Readonly<Record<RowKey, () => string>> = {
  'my-places': m.category_my_places,
  restaurants: m.category_restaurants,
  cafes: m.category_cafes,
  bars: m.category_bars,
  'fast-food': m.category_fast_food,
  bakeries: m.category_bakeries,
  'ice-cream': m.category_ice_cream,
  chocolate: m.category_chocolate,
  delis: m.category_delis,
  nightclubs: m.category_nightclubs,
  groceries: m.category_groceries,
  markets: m.category_markets,
  greengrocers: m.category_greengrocers,
  cheese: m.category_cheese,
  butchers: m.category_butchers,
  wine: m.category_wine,
  clothes: m.category_clothes,
  bookshops: m.category_bookshops,
  newsagents: m.category_newsagents,
  florists: m.category_florists,
  diy: m.category_diy,
  phones: m.category_phones,
  toys: m.category_toys,
  stationery: m.category_stationery,
  music: m.category_music,
  'cash-machines': m.category_cash_machines,
  banks: m.category_banks,
  'post-offices': m.category_post_offices,
  hairdressers: m.category_hairdressers,
  beauty: m.category_beauty,
  opticians: m.category_opticians,
  laundries: m.category_laundries,
  'town-halls': m.category_town_halls,
  police: m.category_police,
  coworking: m.category_coworking,
  pharmacies: m.category_pharmacies,
  doctors: m.category_doctors,
  hospitals: m.category_hospitals,
  vets: m.category_vets,
  'pet-shops': m.category_pet_shops,
  museums: m.category_museums,
  monuments: m.category_monuments,
  cinemas: m.category_cinemas,
  theatres: m.category_theatres,
  libraries: m.category_libraries,
  'places-of-worship': m.category_places_of_worship,
  'escape-games': m.category_escape_games,
  parks: m.category_parks,
  playgrounds: m.category_playgrounds,
  gyms: m.category_gyms,
  'swimming-pools': m.category_swimming_pools,
  cemeteries: m.category_cemeteries,
  metro: m.category_metro,
  bikes: m.category_bikes,
  fuel: m.category_fuel,
  charging: m.category_charging,
  'car-parks': m.category_car_parks,
  toilets: m.category_toilets,
  'drinking-water': m.category_drinking_water,
  hotels: m.category_hotels
};

const nameOf = (category: RowKey): string => CATEGORY_NAMES[category]();

const nameIn =
  (choice: CategoryChoice) =>
  (category: RowKey): string =>
    nameGivenIn(choice, category) ?? nameOf(category);

export { nameIn };
