import React, { useMemo } from 'react';
import { m } from 'framer-motion';
import { useIntl } from '@edx/frontend-platform/i18n';

import messages from '../../messages';
import { onView, useAnimation, withParent } from '../../animations';
import CardFrame from './CardFrame';
import { cardPropTypes } from './propTypes';

const DAY_MS = 24 * 60 * 60 * 1000;
const LEVELS = [0, 1, 2, 3, 4];

/**
 * Every day of the data's year, padded so the first column starts on a Sunday. Each cell has its
 * week column, weekday row and wave index (column + row), used to fill the calendar in a wave.
 */
export function buildCells(days) {
  const dates = Object.keys(days).sort();
  if (!dates.length) { return []; }
  const year = Number(dates[0].slice(0, 4));
  const first = Date.UTC(year, 0, 1);
  const last = Date.UTC(year, 11, 31);
  const max = Math.max(...Object.values(days), 1);
  const cells = Array.from({ length: new Date(first).getUTCDay() }, (_, i) => ({ key: `pad-${i}`, level: null }));
  for (let t = first; t <= last; t += DAY_MS) {
    const iso = new Date(t).toISOString().slice(0, 10);
    const count = days[iso] || 0;
    cells.push({
      key: iso, iso, count, level: count ? Math.ceil((count / max) * 4) : 0,
    });
  }
  return cells.map((cell, index) => {
    const column = Math.floor(index / 7);
    const row = index % 7;
    return {
      ...cell, column, row, wave: column + row,
    };
  });
}

/** Week column of the first day of each month, for the month labels. */
export function monthStarts(cells) {
  return cells.filter((cell) => cell.iso && cell.iso.endsWith('-01')).map((cell) => ({
    month: cell.iso.slice(0, 7), column: cell.column,
  }));
}

export function summarize(days) {
  let active = 0;
  let busiest = null;
  Object.entries(days).forEach(([iso, count]) => {
    if (count > 0) { active += 1; }
    if (count > 0 && (!busiest || count > busiest.count)) { busiest = { iso, count }; }
  });
  return { active, busiest };
}

/**
 * Calendar heatmap that fills in a diagonal wave. The grid is decorative (`aria-hidden`); the
 * summary under it (active days, busiest day) is its text alternative.
 */
const HeatmapCard = ({ stat, featured = false }) => {
  const intl = useIntl();
  const heatmap = useAnimation('heatmap');
  const cell = useAnimation('heatmapCell');
  const days = useMemo(() => stat.data.days || {}, [stat.data.days]);
  const cells = useMemo(() => buildCells(days), [days]);
  const months = useMemo(() => monthStarts(cells), [cells]);
  const { active, busiest } = useMemo(() => summarize(days), [days]);
  const columns = cells.length ? cells[cells.length - 1].column + 1 : 0;

  return (
    <CardFrame stat={stat} featured={featured} wide>
      <div className="yir-heatmap-scroll" aria-hidden="true">
        <div className="yir-heatmap" style={{ '--yir-heatmap-columns': columns }}>
          <div className="yir-heatmap__months">
            {months.map(({ month, column }) => (
              <span key={month} style={{ gridColumnStart: column + 1 }}>
                {intl.formatDate(`${month}-01T00:00:00Z`, { month: 'short', timeZone: 'UTC' })}
              </span>
            ))}
          </div>
          <m.div className="yir-heatmap__days" {...onView(heatmap, { amount: 0.3 })}>
            {cells.map((day) => (day.level === null
              ? <span key={day.key} className="yir-day yir-day--pad" />
              : (
                <m.span
                  key={day.key}
                  className="yir-day"
                  data-level={day.level}
                  title={`${intl.formatDate(`${day.iso}T00:00:00Z`, { dateStyle: 'medium', timeZone: 'UTC' })}: ${intl.formatNumber(day.count)}`}
                  custom={day.wave}
                  {...withParent(cell)}
                />
              )))}
          </m.div>
        </div>
      </div>
      <div className="yir-heatmap__footer">
        <ul className="yir-heatmap__stats">
          <li>{intl.formatMessage(messages.heatmapSummary, { count: active })}</li>
          {busiest && (
            <li>
              {intl.formatMessage(messages.heatmapBusiest, {
                date: intl.formatDate(`${busiest.iso}T00:00:00Z`, { month: 'long', day: 'numeric', timeZone: 'UTC' }),
                count: intl.formatNumber(busiest.count),
              })}
            </li>
          )}
        </ul>
        <div className="yir-heatmap__legend" aria-hidden="true">
          <span>{intl.formatMessage(messages.heatmapLess)}</span>
          {LEVELS.map((level) => <span key={level} className="yir-day" data-level={level} />)}
          <span>{intl.formatMessage(messages.heatmapMore)}</span>
        </div>
      </div>
    </CardFrame>
  );
};

HeatmapCard.propTypes = cardPropTypes;

export default HeatmapCard;
