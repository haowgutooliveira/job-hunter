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
// jsdom não implementa visualViewport, usado pelos overlays (menu/diálogo) do Vuetify
(globalThis as any).visualViewport ??= Object.assign(new EventTarget(), { width: 1024, height: 768, offsetLeft: 0, offsetTop: 0, scale: 1 });
(window as any).visualViewport ??= (globalThis as any).visualViewport;
