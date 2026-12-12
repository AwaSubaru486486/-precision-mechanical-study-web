import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { Blocks } from "../../src/Blocks";

it("uses the verified fallback when an interaction is unavailable", () => {
  const html = renderToStaticMarkup(
    <Blocks
      items={[
        {
          type: "interaction",
          component: "unknown",
          title: "位置",
          parameters: {},
          fallback: {
            type: "figure",
            asset: "assets/figure.svg",
            alt: "位置图",
          },
        },
      ]}
    />,
  );
  expect(html).toContain('alt="位置图"');
  expect(html).not.toContain('type="range"');
});
it("renders formulas as accessible math", () => {
  expect(
    renderToStaticMarkup(<Blocks items={[{ type: "equation", tex: "x^2" }]} />),
  ).toContain("<math");
});

it.each([
  {},
  { spanMeters: 0, loadPositionMeters: 0, loadNewtons: 120 },
  { spanMeters: 6, loadPositionMeters: 7, loadNewtons: 120 },
  { spanMeters: 6, loadPositionMeters: 2, loadNewtons: -120 },
  { spanMeters: Infinity, loadPositionMeters: 2, loadNewtons: 120 },
])("falls back for unsupported beam parameters", (parameters) => {
  const html = renderToStaticMarkup(<Blocks items={[{
    type: "interaction", title: "隔离梁", component: "statics-free-body",
    parameters: { ...parameters } as Record<string, number>,
    fallback: { type: "figure", asset: "beam.svg", alt: "梁的静态受力图" },
  }]} />);
  expect(html).toContain('alt="梁的静态受力图"');
  expect(html).not.toContain('type="range"');
});
