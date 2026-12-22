//imports cruical libraries and components requried for Cart page
import { useEffect, useRef, useState } from "preact/hooks";

import { ShoppingCart } from "lucide-preact";

import { Button } from "../../components/Buttons";
import { FoodCard } from "../../components/FoodCard";
import { Modal } from "../../components/Modal";
import { RadioGroup } from "../../components/RadioGroup";
import { TextArea } from "../../components/TextArea";
import { useAuth } from "../../context/AuthContext";
import { useCart } from "../../context/CartContext";
import { useToast } from "../../context/ToastContext";
import { formatMoney as money } from "../../lib/format";
import { supabase } from "../../lib/supabase";

const PAYMENT_METHODS = [
  { value: "online_banking", label: "Online banking" },
  { value: "cod", label: "Cash" },
];

//retrives user information to check if the user is logged in correctly
export function Cart() {
  const { user, loading, openAuthModal } = useAuth();

  //displays loading message if the page is still loading
  if (loading) return <p>Loading...Please wait :3...</p>;

  //checks if the user is logged in or not, and prompts the user to log in
  if (!user) {
    return (
      <div class="mx-auto max-w-lg space-y-4">
        <h1 class="text-4xl">My Cart</h1>
        <p>Please log in to view your cart.</p>
        <Button onClick={openAuthModal}>Login/Register</Button>
      </div>
    );
  }

  return <CartPage key={user.id} user={user} />;
}

//main cart page that hadnles the fyunctions for Cart
function CartPage({ user }) {
  const {
    items,
    loading,
    error,
    busyItemId,
    increment,
    decrement,
    remove,
    refresh,
  } = useCart();

  const { showToast } = useToast();
  const [working, setWorking] = useState(false);
  const [message, setMessage] = useState("");
  const [checkoutError, setCheckoutError] = useState("");
  const [activeCheckout, setActiveCheckout] = useState(null);
  const [defaultAddress, setDefaultAddress] = useState("");
  const locked = useRef(false);
  const requests = useRef(new Map());

  useEffect(() => {
    if (!user?.id) return;
    let cancelled = false;

    async function loadProfileAddress() {
      const { data, error: profileError } = await supabase
        .from("profiles")
        .select("address")
        .eq("id", user.id)
        .maybeSingle();

      if (cancelled || profileError) return;
      if (data?.address) {
        setDefaultAddress(data.address);
      }
    }

    loadProfileAddress();
    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  //items in the cart are grouped by ID, which allows for multiple orders to exist within the Cart
  const groups = Object.values(
    items.reduce((result, item) => {
      if (!result[item.cart_id]) {
        result[item.cart_id] = [];
      }

      result[item.cart_id].push(item);
      return result;
    }, {}),
  );

  const busy = working || busyItemId !== null;

  //error handling for cart page, if the item is busy or something went wrong, a message will load to le tthe user know
  async function runAction(action) {
    if (locked.current || busyItemId !== null) return;

    locked.current = true;
    setWorking(true);
    setCheckoutError("");
    setMessage("");

    try {
      await action();
    } catch (err) {
      setCheckoutError(err.message || "Something went wrong.");
    } finally {
      locked.current = false;
      setWorking(false);
    }
  }

  //this is for checkout, if the user selects an order from the list of orders from cart, they can checkut said order to pay for it
  async function checkout(cartItems, orderType, address, paymentMethod) {
    await runAction(async () => {
      const cartId = cartItems[0].cart_id;

      const key = JSON.stringify([
        cartId,
        orderType,
        address,
        paymentMethod,
        cartItems
          .map((item) => `${item.cart_item_id}:${item.quantity}:${item.price}`)
          .sort(),
      ]);

      if (!requests.current.has(key)) {
        requests.current.set(key, crypto.randomUUID());
      }
      //the user can select either pick up or delivery
      const params = {
        p_cart_id: cartId,
        p_request_id: requests.current.get(key),
        p_payment_method: paymentMethod,
        ...(orderType === "delivery" ? { p_delivery_address: address } : {}),
      };

      const { data, error } = await supabase.rpc(
        orderType === "pickup" ? "checkout_pickup" : "checkout_delivery",
        params,
      );

      if (error) throw error;

      const { error: receiptError } = await supabase.functions.invoke(
        "send-order-receipt",
        { body: { transactionId: data } },
      );

      setActiveCheckout(null);

      if (receiptError) {
        showToast("Payment successful! Order placed.", { duration: 4000 });
        setCheckoutError(
          `Order placed (ID: ${data}), but receipt email failed: ${receiptError.message}`,
        );
      } else {
        showToast("Payment successful! Receipt sent to your email.", {
          duration: 4000,
        });
        setMessage(
          `Order placed successfully! Receipt sent to your email. Order ID: ${data}`,
        );
      }

      //if the order is succefully placed, the cart will refresh to show the updated cart items
      try {
        await refresh();
        requests.current.delete(key);
      } catch {
        setCheckoutError(
          "Order placed, but the cart could not refresh. Reload the page.",
        );
      }
    });
  }

  if (loading) return <p>Loading your cart...Please wait :3...</p>;

  const activeItems = activeCheckout
    ? items.filter((item) => item.cart_id === activeCheckout.cartId)
    : [];

  return (
    <div class="mx-auto flex max-w-2xl flex-col gap-4">
      <h1 class="text-4xl">My Cart</h1>

      {message && (
        <p class="text-gr text-sm break-all" role="status">
          {message}
        </p>
      )}

      {(checkoutError || error) && (
        <p class="text-re text-sm" role="alert">
          {checkoutError || error}
        </p>
      )}

      {groups.length === 0 && (
        <div class="card flex flex-col items-center gap-3 p-8">
          <ShoppingCart size={36} class="text-tx-2" />

          <p>
            Your cart is empty. Remember, you're not you when you're hungry!
          </p>

          <a href="/" class="btn btn-primary">
            Browse restaurants
          </a>

          {error && (
            <Button
              variant="secondary"
              disabled={busy}
              onClick={() => window.location.reload()}
            >
              Retry
            </Button>
          )}
        </div>
      )}

      {groups.map((cartItems) => (
        <VendorCart
          key={cartItems[0].cart_id}
          items={cartItems}
          defaultAddress={defaultAddress}
          busy={busy}
          increment={(id) => runAction(() => increment(id))}
          decrement={(id) => runAction(() => decrement(id))}
          remove={(id) => runAction(() => remove(id))}
          onOpenCheckout={(payload) => {
            setCheckoutError("");
            setActiveCheckout(payload);
          }}
        />
      ))}

      <CheckoutModal
        key={activeCheckout?.cartId ?? "closed"}
        open={Boolean(activeCheckout)}
        busy={busy}
        error={checkoutError}
        checkoutState={activeCheckout}
        items={activeItems}
        onClose={() => !busy && setActiveCheckout(null)}
        onConfirm={(paymentMethod) =>
          checkout(
            activeItems,
            activeCheckout.orderType,
            activeCheckout.address,
            paymentMethod,
          )
        }
      />
    </div>
  );
}

//these functions are for the cart, where the user can edit their orders, such as adding, reducing, deleting their orders
function VendorCart({
  items,
  defaultAddress,
  busy,
  increment,
  decrement,
  remove,
  onOpenCheckout,
}) {
  const [orderType, setOrderType] = useState("pickup");
  const [customAddress, setCustomAddress] = useState(null);

  const cartId = items[0].cart_id;
  const address = customAddress ?? defaultAddress;
  const trimmedAddress = address.trim();

  const subtotal = items.reduce((sum, item) => sum + Number(item.subtotal), 0);

  //if any og the ietms are undavaiblble, the user will be notified if the saif item is unavaible
  const unavailable = items.some((item) => item.is_available === false);

  //this is the html part of the Cart page, so the styles of the page is determiend here
  return (
    <section class="card flex flex-col gap-4 p-5">
      <h2 class="text-2xl">{items[0].vendor_name}</h2>

      {items.map((item) => (
        <FoodCard
          key={item.cart_item_id}
          name={item.food_name}
          image={item.image}
          price={item.price}
          subtotal={item.subtotal}
          available={item.is_available !== false}
          quantity={item.quantity}
          busy={busy}
          onIncrement={() => increment(item.item_id)}
          onDecrement={() => decrement(item.item_id)}
          onRemove={() => remove(item.cart_item_id)}
        />
      ))}

      <fieldset disabled={busy} class="flex flex-col gap-3">
        <RadioGroup
          label="Order type"
          name={`order-type-${cartId}`}
          options={[
            { value: "pickup", label: "Pickup" },
            { value: "delivery", label: "Delivery" },
          ]}
          value={orderType}
          onChange={(event) => setOrderType(event.currentTarget.value)}
        />

        {orderType === "delivery" && (
          <TextArea
            id={`address-${cartId}`}
            label="Delivery address"
            rows={3}
            value={address}
            onInput={(event) => setCustomAddress(event.currentTarget.value)}
          />
        )}
      </fieldset>

      {unavailable && (
        <p class="text-re text-sm">Remove unavailable items before checkout.</p>
      )}

      <div class="border-ui-3 flex justify-between border-t pt-4 text-lg font-bold">
        <span>Subtotal</span>

        <span class="tabular-nums">{money(subtotal)}</span>
      </div>

      <Button
        disabled={
          busy || unavailable || (orderType === "delivery" && !trimmedAddress)
        }
        onClick={() =>
          onOpenCheckout({
            cartId,
            vendorName: items[0].vendor_name,
            orderType,
            address: orderType === "delivery" ? trimmedAddress : "",
          })
        }
      >
        {busy ? "Please wait..." : "Place Order"}
      </Button>
    </section>
  );
}

function CheckoutModal({
  open,
  busy,
  error,
  checkoutState,
  items,
  onClose,
  onConfirm,
}) {
  const [paymentMethod, setPaymentMethod] = useState("online_banking");

  if (!open || !checkoutState) return null;

  const subtotal = items.reduce((sum, item) => sum + Number(item.subtotal), 0);

  return (
    <Modal
      open={open}
      title="Checkout"
      onClose={onClose}
      disableClose={busy}
      class="max-w-lg"
    >
      <div class="border-ui-3 bg-bg flex max-h-72 flex-col gap-3 overflow-y-auto rounded-2xl border p-4">
        <div class="flex items-center justify-between gap-2 text-sm">
          <span class="font-semibold">{checkoutState.vendorName}</span>
          <span class="text-tx-2 capitalize">{checkoutState.orderType}</span>
        </div>

        {items.map((item) => (
          <div
            key={item.cart_item_id}
            class="border-ui-3 flex items-center justify-between gap-3 border-t pt-2.5 text-sm first:border-t-0 first:pt-0"
          >
            <div class="min-w-0">
              <p class="truncate font-medium">
                {item.quantity} × {item.food_name}
              </p>
              <p class="text-tx-2 text-xs tabular-nums">
                {money(item.price)} each
              </p>
            </div>
            <span class="shrink-0 font-semibold tabular-nums">
              {money(item.subtotal)}
            </span>
          </div>
        ))}

        {checkoutState.orderType === "delivery" && checkoutState.address && (
          <p class="text-tx-2 border-ui-3 border-t pt-2.5 text-xs">
            Deliver to: {checkoutState.address}
          </p>
        )}

        <div class="border-ui-3 flex justify-between border-t pt-2.5 text-sm font-bold">
          <span>Total</span>
          <span class="tabular-nums">{money(subtotal)}</span>
        </div>
      </div>

      <fieldset disabled={busy}>
        <RadioGroup
          label="Payment Method"
          name={`payment-method-${checkoutState.cartId}`}
          options={PAYMENT_METHODS}
          value={paymentMethod}
          onChange={(event) => setPaymentMethod(event.currentTarget.value)}
          columns={2}
        />
      </fieldset>

      {error && (
        <p class="text-re text-sm" role="alert">
          {error}
        </p>
      )}

      <Button
        type="button"
        disabled={busy || items.length === 0}
        onClick={() => onConfirm(paymentMethod)}
        class="w-full"
      >
        {busy ? "Processing..." : "Checkout"}
      </Button>
    </Modal>
  );
}
