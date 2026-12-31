/** Round numbers that cover a range, about `count` of them, so that a chart's lines are easy to read. */
export function ticksFor(min: number, max: number, count = 3): number[] {
  const rough = Math.max(max - min, 1) / count;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 5, 10].map((n) => n * power).find((size) => size >= rough)!;
  const first = Math.floor(min / step);
  const last = Math.max(first + 1, Math.ceil(max / step));
  return Array.from({ length: last - first + 1 }, (_, i) => Number(((first + i) * step).toPrecision(12)));
}

/** Which labels fit without touching. Earlier in `order` wins. */
export function labelsThatFit(places: readonly number[], gap: number, order: readonly number[]): Set<number> {
  const kept = new Set<number>();
  for (const i of order) {
    const place = places[i];
    if (place !== undefined && [...kept].every((other) => Math.abs(places[other]! - place) >= gap)) kept.add(i);
  }
  return kept;
}
