import { describe, expect, it } from "vitest";
import { cartCheckoutMessage, cartCheckoutWhatsappUrl, itemOrderWhatsappUrl } from "../lib/cart/message";

describe("cart checkout message", () => {
  it("creates a numbered list and includes quantities only when needed", () => {
    expect(cartCheckoutMessage([
      { name: "Thunder Vase", quantity: 1 },
      { name: "Frames Chair", quantity: 2 }
    ])).toBe("Ideas I want, Plus some:\n1. Thunder Vase\n2. Frames Chair ×2");
  });

  it("encodes the same message into the ITEMS WhatsApp checkout link", () => {
    expect(cartCheckoutWhatsappUrl([{ name: "Thunder Vase", quantity: 1 }])).toBe(
      "http://wa.me/60176226280?text=Ideas%20I%20want%2C%20Plus%20some%3A%0A1.%20Thunder%20Vase"
    );
  });
});

describe("instant item order message", () => {
  it("uses the admin message and preserves line breaks and special characters", () => {
    const message = "Hello! I'd like the vase & stand.\nIs it available? 花";
    const url = new URL(itemOrderWhatsappUrl("Thunder Vase", message));
    expect(url.searchParams.get("text")).toBe(message);
  });

  it.each([undefined, null, "", "  \n "])("falls back for an unset or blank message (%s)", (message) => {
    const url = new URL(itemOrderWhatsappUrl("Thunder Vase", message));
    expect(url.searchParams.get("text")).toBe("Ideas I want, Plus some:\n1. Thunder Vase");
  });
});
