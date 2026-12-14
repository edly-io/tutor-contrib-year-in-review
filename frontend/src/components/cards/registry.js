/**
 * Which component renders a stat: a component registered for its id wins, then one for its type,
 * then GenericCard. Register more from a plugin or a fork:
 *
 *   registerCard({ type: 'radar', component: RadarCard });
 *   registerCard({ id: 'speeches_given', component: SpeechesCard });
 */
import BarsCard from './BarsCard';
import GenericCard from './GenericCard';
import HeatmapCard from './HeatmapCard';
import HighlightCard from './HighlightCard';
import ListCard from './ListCard';
import NumberCard from './NumberCard';

const byType = {
  number: NumberCard,
  list: ListCard,
  bars: BarsCard,
  heatmap: HeatmapCard,
  highlight: HighlightCard,
};
const byId = {};

export function registerCard({ id, type, component }) {
  if (!component || (!id && !type)) {
    throw new Error('registerCard needs a component and an id or a type');
  }
  if (id) { byId[id] = component; } else { byType[type] = component; }
}

export function getCardComponent(stat) {
  return byId[stat.id] || byType[stat.type] || GenericCard;
}
