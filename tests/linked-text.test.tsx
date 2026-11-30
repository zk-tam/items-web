import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { LinkedText } from "../components/ui/LinkedText";

it("underlines web addresses and preserves surrounding punctuation and line breaks", () => {
  const description = "Try https://arcy5.vercel.app/, or visit\nwww.example.com.";
  const html = renderToStaticMarkup(<LinkedText>{description}</LinkedText>);

  expect(html).toContain('href="https://arcy5.vercel.app/"');
  expect(html).toContain('href="https://www.example.com"');
  expect(html.match(/class="[^"]*\bunderline\b/g)).toHaveLength(2);
  expect(html).toContain("</a>, or visit\n");
  expect(html.replace(/<[^>]+>/g, "")).toBe(description);
});
