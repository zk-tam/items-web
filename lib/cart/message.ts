export type CheckoutCartItem = {
  name: string;
  quantity: number;
};

export function cartCheckoutMessage(items: CheckoutCartItem[]) {
  return [
    "Ideas I want, Plus some:",
    ...items.map((item, index) => `${index + 1}. ${item.name}${item.quantity > 1 ? ` ×${item.quantity}` : ""}`)
  ].join("\n");
}

export function cartCheckoutWhatsappUrl(items: CheckoutCartItem[]) {
  return `http://wa.me/60176226280?text=${encodeURIComponent(cartCheckoutMessage(items))}`;
}

export function itemOrderWhatsappUrl(itemName: string, customMessage?: string | null) {
  const message = customMessage?.trim()
    ? customMessage
    : cartCheckoutMessage([{ name: itemName, quantity: 1 }]);
  return `http://wa.me/60176226280?text=${encodeURIComponent(message)}`;
}
