import { createFileRoute, Link } from "@tanstack/react-router";
import { Minus, Plus, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { ProductImage } from "@/components/ProductCard";
import {
  buildUpiUrl,
  buildWhatsAppMessage,
  clearCart,
  inr,
  placeOrder,
  removeFromCart,
  setCartQty,
  UPI_VPA,
  useStore,
  validateCoupon,
  type Coupon,
  WHATSAPP_NUMBER,
} from "@/lib/store";

function openUrl(url: string, sameTab = false) {
  try {
    const a = document.createElement("a");
    a.href = url;
    if (!sameTab) {
      a.target = "_blank";
      a.rel = "noopener noreferrer";
    }
    document.body.appendChild(a);
    a.click();
    a.remove();
    return true;
  } catch {
    return false;
  }
}


export const Route = createFileRoute("/cart")({
  head: () => ({
    meta: [
      { title: "Shopping Cart — Remo Collections" },
      { name: "description", content: "Review your items and place your order on WhatsApp." },
      { property: "og:title", content: "Shopping Cart — Remo Collections" },
      { property: "og:description", content: "Review your items and place your order on WhatsApp." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: CartPage,
});

function CartPage() {
  const { cart, products, categoryPages } = useStore();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: "", address: "", phone: "", payment: "COD" as "COD" | "UPI" });
  const [done, setDone] = useState<{ wa: string; upi: string | null } | null>(null);
  const [codeInput, setCodeInput] = useState("");
  const [applied, setApplied] = useState<{ coupon: Coupon; discount: number } | null>(null);
  const [couponError, setCouponError] = useState("");
  const waTimerRef = useRef<number | undefined>(undefined);

  // Clear any pending WhatsApp hand-off so a page change can't fire it after unmount.
  useEffect(() => () => window.clearTimeout(waTimerRef.current), []);

  const productById = new Map(products.map((product) => [product.id, product]));
  Object.values(categoryPages).forEach((page) => {
    page?.products.forEach((product) => productById.set(product.id, product));
  });
  const rows = cart
    .map((c) => ({ item: c, product: productById.get(c.productId) }))
    .filter((r) => r.product);

  const subtotal = rows.reduce((a, r) => a + r.product!.price * r.item.qty, 0);

  // Re-check the applied coupon whenever the basket changes.
  useEffect(() => {
    if (!applied) return;
    const res = validateCoupon(applied.coupon.code, subtotal);
    if (!res.ok) {
      setApplied(null);
      setCouponError(res.reason);
    } else if (res.discount !== applied.discount) {
      setApplied({ coupon: res.coupon, discount: res.discount });
    }
  }, [subtotal, applied]);

  const discount = applied ? Math.min(applied.discount, subtotal) : 0;
  const total = Math.max(0, subtotal - discount);

  function applyCoupon() {
    const res = validateCoupon(codeInput, subtotal);
    if (!res.ok) {
      setApplied(null);
      setCouponError(res.reason);
      toast.error(res.reason);
      return;
    }
    setApplied({ coupon: res.coupon, discount: res.discount });
    setCouponError("");
    setCodeInput("");
    toast.success(`Coupon ${res.coupon.code} applied — you saved ${inr(res.discount)}`);
  }

  function removeCoupon() {
    setApplied(null);
    setCouponError("");
  }

  function confirmOrder(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim() || !form.address.trim() || !/^[0-9+\s-]{10,15}$/.test(form.phone.trim())) {
      toast.error("Please enter a valid name, address and 10-digit mobile number");
      return;
    }
    const isUpi = form.payment === "UPI";
    const order = placeOrder({
      customer: {
        name: form.name.trim(),
        address: form.address.trim(),
        phone: form.phone.trim(),
        payment: isUpi ? `UPI (${UPI_VPA})` : "Cash on Delivery",
      },
      items: rows.map((r) => ({
        title: r.product!.title,
        size: r.item.size,
        qty: r.item.qty,
        price: r.product!.price,
      })),
      subtotal,
      couponCode: applied ? applied.coupon.code : "",
      discount,
      total,
    });

    const upi = isUpi ? buildUpiUrl(order.total, order.id) : null;
    const wa = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(buildWhatsAppMessage(order))}`;

    // Trigger synchronously via a real link click (popup blockers swallow window.open).
    // The UPI intent must open in the same tab so the installed payment app takes over.
    let waTimer: number | undefined;
    if (upi) {
      openUrl(upi, true);
      waTimer = window.setTimeout(() => openUrl(wa), 1200);
    } else {
      openUrl(wa);
    }
    waTimerRef.current = waTimer;

    setDone({ wa, upi });
    setApplied(null);
    clearCart();
    setOpen(false);
    toast.success(isUpi ? "Opening your UPI app…" : "Order placed! Opening WhatsApp…");
  }

  return (
    <div className="mx-auto box-border w-full max-w-6xl overflow-x-hidden px-4 py-6 sm:py-8">
      <h1 className="font-display text-2xl font-bold">Shopping Cart</h1>

      {done && (
        <div className="mt-6 rounded-xl border border-border bg-card p-5 shadow-card">
          <p className="font-display font-bold">Order placed successfully</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {done.upi
              ? "Complete the payment in your UPI app, then send the order details on WhatsApp."
              : "If WhatsApp didn't open automatically, tap the button below to send your order details."}
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            {done.upi && (
              <a
                href={done.upi}
                className="inline-flex rounded-md bg-primary px-6 py-3 text-sm font-bold text-primary-foreground shadow-card"
              >
                Pay via UPI
              </a>
            )}
            <a
              href={done.wa}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex rounded-md bg-accent px-6 py-3 text-sm font-bold text-accent-foreground shadow-card"
            >
              Send order on WhatsApp
            </a>
          </div>
        </div>
      )}



      {rows.length === 0 ? (
        <p className="mt-6 text-muted-foreground">
          Your cart is empty.{" "}
          <Link to="/" className="font-semibold text-primary hover:underline">
            Continue shopping
          </Link>
        </p>
      ) : (
        <div className="mt-6 grid w-full max-w-full grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="min-w-0 space-y-4 lg:col-span-2">
            {rows.map(({ item, product }) => (
              <div
                key={item.id}
                className="grid w-full max-w-full grid-cols-[5rem_minmax(0,1fr)] gap-3 overflow-hidden rounded-xl border border-border bg-card p-3 shadow-card sm:grid-cols-[6rem_minmax(0,1fr)_auto] sm:gap-4"
              >
                <Link
                  to="/product/$id"
                  params={{ id: product!.id }}
                  className="h-24 w-20 shrink-0 overflow-hidden rounded-md bg-secondary sm:h-28 sm:w-24"
                >
                  <ProductImage product={product!} />
                </Link>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{product!.title}</p>
                  <p className="text-xs text-muted-foreground">Size: {item.size}</p>
                  <p className="mt-1 font-display font-bold">{inr(product!.price)}</p>
                  <div className="mt-2 flex min-w-0 flex-wrap items-center gap-2 sm:gap-3">
                    <div className="flex shrink-0 items-center rounded-md border border-input">
                      <button
                        type="button"
                        aria-label="Decrease quantity"
                        onClick={() => setCartQty(item.id, item.qty - 1)}
                        className="px-2 py-1"
                      >
                        <Minus className="h-4 w-4" />
                      </button>
                      <span className="w-8 text-center text-sm font-semibold">{item.qty}</span>
                      <button
                        type="button"
                        aria-label="Increase quantity"
                        onClick={() => setCartQty(item.id, item.qty + 1)}
                        className="px-2 py-1"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.id)}
                      className="inline-flex min-w-0 items-center gap-1 text-xs font-semibold text-destructive"
                    >
                      <Trash2 className="h-4 w-4" /> Remove
                    </button>
                  </div>
                </div>
                <p className="col-start-2 truncate font-display font-bold sm:col-start-auto sm:shrink-0">
                  {inr(product!.price * item.qty)}
                </p>
              </div>
            ))}
          </div>

          <aside className="h-fit min-w-0 w-full max-w-full overflow-hidden rounded-xl border border-border bg-card p-4 shadow-card sm:p-5">
            <h2 className="font-display text-lg font-bold">Price Details</h2>
            <div className="mt-4 space-y-2 text-sm">
              <Row label={`Items (${rows.reduce((a, r) => a + r.item.qty, 0)})`} value={inr(subtotal)} />
              <Row label="Delivery" value="Free" />
              {applied && (
                <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 text-success">
                  <span className="min-w-0 font-semibold">Coupon Discount ({applied.coupon.code})</span>
                  <span className="shrink-0 font-semibold">-{inr(discount)}</span>
                </div>
              )}
              <div className="border-t border-border pt-3">
                <Row label="Total Amount" value={inr(total)} bold />
              </div>
            </div>

            <div className="mt-4 rounded-md border border-dashed border-input p-3">
              {applied ? (
                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-success">{applied.coupon.code} applied</p>
                    <p className="text-xs text-muted-foreground">You saved {inr(discount)}</p>
                  </div>
                  <button
                    type="button"
                    onClick={removeCoupon}
                    aria-label="Remove coupon"
                    className="rounded-md border border-input px-3 py-1.5 text-xs font-bold text-destructive"
                  >
                    ✕ Remove
                  </button>
                </div>
              ) : (
                <>
                  <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
                    Have a Promo/Coupon Code?
                  </p>
                  <div className="mt-2 grid w-full grid-cols-[minmax(0,1fr)_auto] gap-2">
                    <input
                      value={codeInput}
                      onChange={(e) => {
                        setCodeInput(e.target.value.toUpperCase());
                        setCouponError("");
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          applyCoupon();
                        }
                      }}
                      placeholder="Enter coupon code"
                      maxLength={24}
                      aria-label="Coupon code"
                      className="min-w-0 flex-1 rounded-md border border-input bg-background px-3 py-2 text-sm uppercase"
                    />
                    <button
                      type="button"
                      onClick={applyCoupon}
                      className="rounded-md bg-primary px-4 py-2 text-sm font-bold text-primary-foreground"
                    >
                      Apply
                    </button>
                  </div>
                  {couponError && (
                    <p className="mt-2 text-xs font-semibold text-destructive">{couponError}</p>
                  )}
                </>
              )}
            </div>
            <button
              type="button"
              onClick={() => setOpen(true)}
              className="mt-5 w-full rounded-md bg-accent px-6 py-3 text-sm font-bold text-accent-foreground shadow-card"
            >
              Place Order
            </button>
            <p className="mt-3 text-center text-xs text-muted-foreground">
              Order is confirmed over WhatsApp. All over India Delivery.
            </p>
          </aside>
        </div>
      )}

      {open && (
        <div className="fixed inset-0 z-50 flex max-w-full items-end justify-center overflow-x-hidden bg-foreground/50 p-4 sm:items-center">
          <form
            onSubmit={confirmOrder}
            className="box-border max-h-[calc(100dvh-2rem)] w-full max-w-md overflow-x-hidden overflow-y-auto rounded-xl bg-card p-4 shadow-float sm:p-5"
          >
            <h2 className="font-display text-xl font-bold">Delivery Details</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              We'll send your order to Remo Collections on WhatsApp.
            </p>
            <div className="mt-4 space-y-3">
              <Field label="Customer Name">
                <input
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  required
                />
              </Field>
              <Field label="Full Delivery Address">
                <textarea
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  rows={3}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  required
                />
              </Field>
              <Field label="Mobile Number">
                <input
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  inputMode="tel"
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  required
                />
              </Field>
              <Field label="Payment Method">
                <div className="grid w-full max-w-full grid-cols-1 gap-3 sm:grid-cols-2">
                  {(
                    [
                      ["COD", "Cash on Delivery", "Pay when it arrives"],
                      ["UPI", "Pay via UPI", "GPay / PhonePe / Paytm"],
                    ] as const
                  ).map(([value, label, hint]) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setForm({ ...form, payment: value })}
                      aria-pressed={form.payment === value}
                      className={`box-border w-full max-w-full rounded-md border px-3 py-2.5 text-left text-sm font-bold ${
                        form.payment === value
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-input bg-background"
                      }`}
                    >
                      {label}
                      <span
                        className={`mt-0.5 block text-[11px] font-medium ${
                          form.payment === value ? "opacity-80" : "text-muted-foreground"
                        }`}
                      >
                        {hint}
                      </span>
                    </button>
                  ))}
                </div>
                {form.payment === "UPI" && (
                  <p className="mt-2 text-xs text-muted-foreground">
                    Paying {inr(total)} to <span className="font-semibold">{UPI_VPA}</span>. Your UPI app opens
                    pre-filled, then WhatsApp confirmation is sent.
                  </p>
                )}
              </Field>

            </div>
            <div className="mt-4 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-md bg-secondary px-3 py-2 text-sm font-bold">
              <span>Total</span>
              <span>{inr(total)}</span>
            </div>
            <div className="mt-4 grid w-full grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="box-border w-full rounded-md border border-input px-4 py-3 text-sm font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="box-border w-full rounded-md bg-primary px-4 py-3 text-sm font-bold text-primary-foreground"
              >
                {form.payment === "UPI" ? `Pay via UPI · ${inr(total)}` : "Confirm Order"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

function Row({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <div
      className={`grid grid-cols-[minmax(0,1fr)_auto] gap-3 ${bold ? "font-display text-base font-bold" : ""}`}
    >
      <span className={`min-w-0 ${bold ? "" : "text-muted-foreground"}`}>{label}</span>
      <span className="shrink-0">{value}</span>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block w-full max-w-full">
      <span className="mb-1 block text-xs font-bold uppercase tracking-wide text-muted-foreground">
        {label}
      </span>
      {children}
    </label>
  );
}
