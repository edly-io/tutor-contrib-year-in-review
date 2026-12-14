import React from 'react';

import CardFrame from './CardFrame';
import { statPropType } from './propTypes';

const DAY_MS = 24 * 60 * 60 * 1000;

/** Every day of the data's year, padded so the first column starts on a Sunday. */
export function buildCells(days) {
  const dates = Object.keys(days).sort();
  if (!dates.length) { return []; }
  const year = Number(dates[0].slice(0, 4));
  const first = Date.UTC(year, 0, 1);
  const last = Date.UTC(year, 11, 31);
  const max = Math.max(...Object.values(days));
  const cells = Array.from({ length: new Date(first).getUTCDay() }, (_, i) => ({ key: `pad-${i}`, level: null }));
  for (let t = first; t <= last; t += DAY_MS) {
    const iso = new Date(t).toISOString().slice(0, 10);
    const count = days[iso] || 0;
    cells.push({
      key: iso, iso, count, level: count ? Math.ceil((count / max) * 4) : 0,
    });
  }
  return cells;
}

const HeatmapCard = ({ stat }) => (
  <CardFrame stat={stat} wide>
    <div className="yir-heatmap" role="img" aria-label={stat.title}>
      {buildCells(stat.data.days || {}).map((cell) => (cell.level === null
        ? <span key={cell.key} />
        : <span key={cell.key} className="yir-day" data-level={cell.level} title={`${cell.iso}: ${cell.count}`} />))}
    </div>
  </CardFrame>
);

HeatmapCard.propTypes = { stat: statPropType.isRequired };

export default HeatmapCard;
