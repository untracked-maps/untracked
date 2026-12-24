import { When, type World } from '@cucumber/cucumber';
import type { Subject } from 'rxjs';
import type { Shortcuts } from '../../domain/shortcuts';

type TabsWorld = World & {
  storedShortcuts: Shortcuts;
  shortcutsElsewhere: Subject<void>;
};

When('another tab makes {string} {string}', function anotherTabMakes(this: TabsWorld, place: string, name: string) {
  this.storedShortcuts = {
    ...this.storedShortcuts,
    [name === 'Maison' ? 'home' : 'work']: { id: place, name: place, coordinates: { longitude: 2.3125, latitude: 48.8661 } }
  };
  this.shortcutsElsewhere.next();
});
