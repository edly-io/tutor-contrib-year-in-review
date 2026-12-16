/**
 * Which component renders the visual of a stat's slide (its value, chart, chips...): a component
 * registered for its id wins, then one for its type, then GenericCard. The slide itself (background,
 * title, description) is drawn around it. Register more from a plugin or a fork:
 *
 *   registerCard({ type: 'radar', component: RadarCard, isEmpty: (stat) => !stat.data.axes?.length });
 *   registerCard({ id: 'speeches_given', component: SpeechesCard });
 *
 * `isEmpty(stat)` (optional) tells when such a stat has nothing to show (its card is then not
 * rendered); the default is the backend's rule (`data/isEmpty.js`).
 */
import defaultIsEmpty from '../../data/isEmpty';
import BarsCard from './BarsCard';
import GenericCard from './GenericCard';
import HeatmapCard from './HeatmapCard';
import HighlightCard from './HighlightCard';
import ListCard from './ListCard';
import NumberCard from './NumberCard';
import PairCard from './PairCard';

const byType = {
  number: NumberCard,
  list: ListCard,
  bars: BarsCard,
  heatmap: HeatmapCard,
  highlight: HighlightCard,
  pair: PairCard,
};
const byId = {};
const emptyByType = {};
const emptyById = {};

export function registerCard({
  id, type, component, isEmpty,
}) {
  if (!component || (!id && !type)) {
    throw new Error('registerCard needs a component and an id or a type');
  }
  if (id) {
    byId[id] = component;
    if (isEmpty) { emptyById[id] = isEmpty; }
  } else {
    byType[type] = component;
    if (isEmpty) { emptyByType[type] = isEmpty; }
  }
}

export function getCardComponent(stat) {
  return byId[stat.id] || byType[stat.type] || GenericCard;
}

/** Whether the stat has nothing to show, by its registered rule or the default one. */
export function isStatEmpty(stat) {
  if (!stat) { return true; }
  const rule = emptyById[stat.id] || emptyByType[stat.type] || defaultIsEmpty;
  return Boolean(rule(stat));
}
