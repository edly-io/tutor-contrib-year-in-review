/**
 * Built-in background illustrations of the slides (original SVG artwork, bundled with the app and
 * loaded on demand: each one is its own small chunk).
 *
 * A stat slide's background is, in this order:
 *
 * 1. `stat.background_image` from the API (the stat class's `background_image`, so a deployment
 *    sets or replaces it by overriding the stat in Python);
 * 2. the illustration registered for the stat id;
 * 3. the illustration registered for the stat type;
 * 4. the default illustration.
 *
 * The intro slide uses the theme's `hero_image_url`, else the `intro` illustration; the summary
 * uses the `summary` illustration. Add or replace illustrations from a plugin or a fork:
 *
 *   registerIllustration({ id: 'speeches_given', component: Podium });           // a component
 *   registerIllustration({ type: 'radar', load: () => import('./RadarArt') });   // lazy-loaded
 *   registerIllustration({ slide: 'intro', component: MyClassroom });
 */
import React, { Suspense, lazy } from 'react';
import PropTypes from 'prop-types';

const loaders = {
  intro: () => import(/* webpackChunkName: "yir-art-classroom" */ './art/Classroom'),
  summary: () => import(/* webpackChunkName: "yir-art-celebration" */ './art/Celebration'),
  'id:courses_enrolled': () => import(/* webpackChunkName: "yir-art-books" */ './art/Books'),
  'id:units_completed': () => import(/* webpackChunkName: "yir-art-checklist" */ './art/Checklist'),
  'id:courses_passed': () => import(/* webpackChunkName: "yir-art-trophy" */ './art/Trophy'),
  'id:certificates_earned': () => import(/* webpackChunkName: "yir-art-diploma" */ './art/Diploma'),
  'id:active_days': () => import(/* webpackChunkName: "yir-art-calendar" */ './art/Calendar'),
  'id:longest_streak': () => import(/* webpackChunkName: "yir-art-flame" */ './art/Flame'),
  'id:activity_by_month': () => import(/* webpackChunkName: "yir-art-month-chart" */ './art/MonthChart'),
  'id:activity_heatmap': () => import(/* webpackChunkName: "yir-art-heat-grid" */ './art/HeatGrid'),
  'id:course_team_roles': () => import(/* webpackChunkName: "yir-art-team" */ './art/Team'),
  'id:library_publishes': () => import(/* webpackChunkName: "yir-art-library" */ './art/Library'),
  'type:number': () => import(/* webpackChunkName: "yir-art-gauge" */ './art/Gauge'),
  'type:list': () => import(/* webpackChunkName: "yir-art-cards" */ './art/Cards'),
  'type:bars': () => import(/* webpackChunkName: "yir-art-columns" */ './art/Columns'),
  'type:heatmap': () => import(/* webpackChunkName: "yir-art-mosaic" */ './art/Mosaic'),
  'type:highlight': () => import(/* webpackChunkName: "yir-art-medal" */ './art/Medal'),
  default: () => import(/* webpackChunkName: "yir-art-lightbulb" */ './art/Lightbulb'),
};

const components = {};

const keyFor = ({ id, type, slide }) => {
  if (slide) { return slide; }
  if (id) { return `id:${id}`; }
  if (type) { return `type:${type}`; }
  return null;
};

export function registerIllustration({
  id, type, slide, component, load,
}) {
  const key = keyFor({ id, type, slide });
  if (!key || (!component && !load)) {
    throw new Error('registerIllustration needs a component or a load function, and an id, a type or a slide');
  }
  if (component) {
    components[key] = component;
    delete loaders[key];
  } else {
    loaders[key] = load;
    delete components[key];
  }
}

const has = (key) => Boolean(key && (components[key] || loaders[key]));

/** Key of the illustration for a stat: its id's, else its type's, else `default`. */
export function illustrationKey(stat) {
  return [stat?.id && `id:${stat.id}`, stat?.type && `type:${stat.type}`].find(has) || 'default';
}

/** Absolute (`https://`, `http://`) or root-relative (`/...`) image URL, else null. */
export function imageUrl(value) {
  if (typeof value !== 'string') { return null; }
  const url = value.trim();
  return /^(https?:\/\/|\/(?!\/))/i.test(url) ? url : null;
}

/**
 * Background of a stat slide (see the order above): `image` (a URL or null) and `illustration`
 * (a key), which is also the fallback when the image fails to load.
 */
export function resolveBackground(stat) {
  return { image: imageUrl(stat?.background_image), illustration: illustrationKey(stat) };
}

/** Background of the intro slide: the theme's `hero_image_url`, else the `intro` illustration. */
export function introBackground(theme) {
  return { image: imageUrl(theme?.hero_image_url), illustration: 'intro' };
}

export const summaryBackground = () => ({ image: null, illustration: 'summary' });

/** Starts loading an illustration (e.g. the next slide's) so it is ready when shown. */
export function preloadIllustration(key) {
  if (key && !components[key] && loaders[key]) {
    loaders[key]().catch(() => {});
  }
}

function getComponent(key) {
  const resolved = has(key) ? key : 'default';
  if (!components[resolved]) {
    components[resolved] = lazy(loaders[resolved]);
  }
  return components[resolved];
}

/** The illustration `name` (a key from above), rendered once loaded (nothing until then). */
export const Illustration = ({ name }) => {
  const Component = getComponent(name);
  return <Suspense fallback={null}><Component /></Suspense>;
};

Illustration.propTypes = { name: PropTypes.string.isRequired };
