import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { Blocks } from "../../src/Study";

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
