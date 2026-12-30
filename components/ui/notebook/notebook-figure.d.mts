/** The two parts of the drawing the app uses. The .mjs file is kept as it came. */
export const HL: {
  inject(root: Document): void;
  mk(tag: string, attrs: Record<string, string>, parent: Element): SVGElement;
};
export const notebook: {
  range: [min: number, value: number, max: number];
  mount(
    host: { stage: Element; svg: SVGElement; read: { textContent: string } },
    value: number,
  ): { destroy(): void };
};
