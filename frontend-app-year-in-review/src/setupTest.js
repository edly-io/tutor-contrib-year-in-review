import '@testing-library/jest-dom';

// jsdom has no IntersectionObserver, which framer-motion's `whileInView` and `useInView` need.
// This one never reports an intersection, so in-view animations stay at their start and tests
// see the final values that screen readers get. Tests can call `observer.trigger()` on
// `IntersectionObserverMock.instances` to bring elements into view.
class IntersectionObserverMock {
  static instances = [];

  constructor(callback) {
    this.callback = callback;
    this.elements = new Set();
    IntersectionObserverMock.instances.push(this);
  }

  observe(element) { this.elements.add(element); }

  unobserve(element) { this.elements.delete(element); }

  disconnect() { this.elements.clear(); }

  takeRecords() { return []; } // eslint-disable-line class-methods-use-this

  trigger() {
    this.callback([...this.elements].map((target) => ({ target, isIntersecting: true, intersectionRatio: 1 })), this);
  }
}

global.IntersectionObserver = IntersectionObserverMock;
global.IntersectionObserverMock = IntersectionObserverMock;
