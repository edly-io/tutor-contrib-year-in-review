import {
  Assignment, BarChart, CalendarMonth, EmojiEvents, Forum, Groups, Insights, LibraryBooks, LocalFireDepartment,
  MilitaryTech, Mic, People, School, SwapHoriz, TaskAlt, Today, Verified, WorkspacePremium,
} from '@openedx/paragon/icons';

/**
 * Paragon icon per built-in stat id, then per illustration name (`stat.illustration`), then per
 * type; add yours with `registerStatIcon`.
 */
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

const byIllustration = {
  microphone: Mic,
  chat: Forum,
  badge: MilitaryTech,
  certificate: WorkspacePremium,
  clipboard: Assignment,
  people: People,
};

const byType = {
  number: Insights,
  list: LibraryBooks,
  bars: BarChart,
  heatmap: CalendarMonth,
  highlight: EmojiEvents,
  pair: SwapHoriz,
};

export function registerStatIcon({
  id, illustration, type, icon,
}) {
  if (id) {
    byId[id] = icon;
  } else if (illustration) {
    byIllustration[illustration] = icon;
  } else if (type) {
    byType[type] = icon;
  }
}

export function getStatIcon(stat) {
  return byId[stat.id] || byIllustration[stat.illustration] || byType[stat.type] || Insights;
}
