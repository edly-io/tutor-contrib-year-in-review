import {
  BarChart, CalendarMonth, EmojiEvents, Groups, Insights, LibraryBooks, LocalFireDepartment, School, TaskAlt,
  Today, Verified, WorkspacePremium,
} from '@openedx/paragon/icons';

/** Paragon icon per built-in stat id, then per type; add yours with `registerStatIcon`. */
const byId = {
  courses_enrolled: School,
  units_completed: TaskAlt,
  courses_passed: Verified,
  certificates_earned: WorkspacePremium,
  active_days: Today,
  longest_streak: LocalFireDepartment,
  activity_by_month: BarChart,
  activity_heatmap: CalendarMonth,
  course_team_roles: Groups,
  library_publishes: LibraryBooks,
};

const byType = {
  number: Insights,
  list: LibraryBooks,
  bars: BarChart,
  heatmap: CalendarMonth,
  highlight: EmojiEvents,
};

export function registerStatIcon({ id, type, icon }) {
  if (id) { byId[id] = icon; } else if (type) { byType[type] = icon; }
}

export function getStatIcon(stat) {
  return byId[stat.id] || byType[stat.type] || Insights;
}
