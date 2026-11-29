// jsdom não implementa ResizeObserver, exigido pelo Vuetify
class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}
globalThis.ResizeObserver = globalThis.ResizeObserver ?? (ResizeObserverStub as any);
globalThis.matchMedia =
  globalThis.matchMedia ??
  ((query: string) =>
    ({ matches: false, media: query, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }) as any);
