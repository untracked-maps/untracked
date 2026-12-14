import { m } from '#i18n/messages';
import { routeWords } from './route-words.presenter';
import type { AlertWords } from './transit-alerts.presenter';
import type { ProposalWords } from './transit-proposals.presenter';

const alertWords: AlertWords = {
  titles: {
    interrupted: () => m.directions_alert_interrupted(),
    'not-served': (station) => m.directions_alert_not_served({ station }),
    disrupted: () => m.directions_alert_disrupted(),
    accessibility: () => m.directions_alert_accessibility()
  },
  causes: new Map([
    ['TECHNICAL_PROBLEM', m.directions_alert_cause_technical],
    ['STRIKE', m.directions_alert_cause_strike],
    ['DEMONSTRATION', m.directions_alert_cause_demonstration],
    ['ACCIDENT', m.directions_alert_cause_accident],
    ['HOLIDAY', m.directions_alert_cause_holiday],
    ['WEATHER', m.directions_alert_cause_weather],
    ['MAINTENANCE', m.directions_alert_cause_maintenance],
    ['CONSTRUCTION', m.directions_alert_cause_construction],
    ['POLICE_ACTIVITY', m.directions_alert_cause_police],
    ['MEDICAL_EMERGENCY', m.directions_alert_cause_medical]
  ]),
  causeAt: (cause, station) => m.directions_alert_cause_at({ cause, station }),
  atStop: (station) => m.directions_alert_at_stop({ station }),
  untilDay: (date) => m.directions_alert_until_day({ date }),
  untilTime: (heure) => m.directions_alert_until_time({ heure }),
  more: (count) => (count === 1 ? m.directions_alert_more_one({ count }) : m.directions_alert_more_many({ count })),
  warnings: {
    interrupted: (ligne) => m.directions_alert_line_interrupted({ ligne }),
    'not-served': (ligne, station) => m.directions_alert_line_not_served({ ligne, station }),
    disrupted: (ligne) => m.directions_alert_line_disrupted({ ligne })
  }
};

const proposalWords: ProposalWords = {
  alerts: alertWords,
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
