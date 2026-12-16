import messages from '../../messages';

/** A stat's unit as text: `days` is translated (with its plural), other units are shown as they are. */
export default function formatUnit(intl, unit, value) {
  if (!unit) { return null; }
  if (unit === 'days') { return intl.formatMessage(messages.days, { count: typeof value === 'number' ? value : 2 }); }
  return String(unit);
}
