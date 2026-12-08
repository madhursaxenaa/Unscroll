import { hydrate, type State } from '@/core/state';
import { buildSampleCatalogue } from '@/data/sample-provider';
import { createEngine } from '@/core/engine';
import { setClock } from '@/core/util';

export const CAT = buildSampleCatalogue();
export const at = (iso: string) => setClock(() => new Date(iso));
export const stateFor = (profile: object): State => hydrate(JSON.parse(JSON.stringify(profile)));
export const engineFor = (profile: object | State) => createEngine('v' in profile ? (profile as State) : stateFor(profile), CAT);
