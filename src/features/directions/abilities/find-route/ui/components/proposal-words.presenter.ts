import { m } from '#i18n/messages';
import { routeWords } from './route-words.presenter';
import type { ProposalWords } from './transit-proposals.presenter';

const proposalWords: ProposalWords = {
  minutes: routeWords.minutes,
  hours: routeWords.hours,
  arrival: routeWords.arrival,
  departure: routeWords.departure,
  badges: {
    subway: (ligne) => m.directions_line_subway({ ligne }),
    rail: (ligne) => m.directions_line_rail({ ligne }),
    tram: (ligne) => m.directions_line_tram({ ligne }),
    bus: (ligne) => m.directions_line_bus({ ligne })
  },
  spoken: {
    subway: (ligne) => m.directions_line_subway_spoken({ ligne }),
    rail: (ligne) => m.directions_line_rail_spoken({ ligne }),
    tram: (ligne) => m.directions_line_tram_spoken({ ligne }),
    bus: (ligne) => m.directions_line_bus_spoken({ ligne })
  },
  followedBy: (start, end) => m.directions_lines_then({ start, end }),
  span: (start, end) => m.directions_proposal_times({ start, end }),
  card: (temps, start, end, lignes) => m.directions_proposal({ temps, start, end, lignes }),
  labels: {
    earliest: m.directions_label_earliest,
    fastest: m.directions_label_fastest,
    simplest: m.directions_label_simplest
  },
  labelled: (nom, carte) => m.directions_proposal_labelled({ nom, carte }),
  priced: (carte, prix) => m.directions_proposal_priced({ carte, prix }),
  leavesIn: (station, minutes) => m.directions_leaves_in({ station, minutes }),
  leavesNow: (station) => m.directions_leaves_now({ station }),
  leavesNowThen: (station, minutes) => m.directions_leaves_now_then({ station, minutes }),
  passes: (station, time) => m.directions_passes({ station, time }),
  train: (station, time, destination) => m.directions_train({ station, time, destination })
};

export { proposalWords };
