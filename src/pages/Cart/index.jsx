//imports cruical libraries and components requried for Cart page
import { useState, useRef } from "preact/hooks";
import { Plus, Minus, Trash2, ShoppingCart } from "lucide-preact";
import { useAuth } from "../../context/AuthContext";
import { useCart } from "../../context/CartContext";
import { supabase } from "../../lib/supabase";
import { Button } from "../../components/Buttons";
import { RadioGroup } from "../../components/RadioGroup";
import { TextArea } from "../../components/TextArea";

//formats the currency in RM0.00 format
const money = (amount) => `RM${Number(amount).toFixed(2)}`;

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
        <Button onClick={openAuthModal}>
          Login/Register
        </Button>
      </div>
    );
  }

  return <CartPage key={user.id} />;
}

//main cart page that hadnles the fyunctions for Cart
function CartPage() {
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

  const [working, setWorking] = useState(false);
  const [message, setMessage] = useState("");
  const [checkoutError, setCheckoutError] = useState("");
  const locked = useRef(false);
  const requests = useRef(new Map());
//items in the cart are grouped by ID, which allows for multiple orders to exist within the Cart
  const groups = Object.values(
    items.reduce((result, item) => {
      if (!result[item.cart_id]) {
        result[item.cart_id] = [];
      }

      result[item.cart_id].push(item);
      return result;
    }, {})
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
      setCheckoutError(
        err.message || "Something went wrong."
      );
    } finally {
      locked.current = false;
      setWorking(false);
    }
  }

  //this is for checkout, if the user selects an order from the list of orders from cart, they can checkut said order to pay for it
  async function checkout(cartItems, orderType, address) {
    await runAction(async () => {
      const cartId = cartItems[0].cart_id;

      const key = JSON.stringify([
        cartId,
        orderType,
        address,
        cartItems.map((item) =>
          `${item.cart_item_id}:${item.quantity}:${item.price}`
        ).sort(),
      ]);

      if (!requests.current.has(key)) {
        requests.current.set(key, crypto.randomUUID());
      }
//the user can select either pick up or delivery
      const params = {
        p_cart_id: cartId,
        p_request_id: requests.current.get(key),
        ...(orderType === "delivery"
          ? { p_delivery_address: address }
          : {}),
      };

      const { data, error } = await supabase.rpc(
        orderType === "pickup"
          ? "checkout_pickup"
          : "checkout_delivery",
        params
      );

      if (error) throw error;

      //if order is placed succesfully, a message will notify the user
      setMessage(
        `Order placed successfully.Thank you for your order! ( ˶ˆᗜˆ˵ ) Payment is pending. Order ID: ${data}`
      );

      //if the order is succefully placed, the cart will refresh to show the updated cart items
      try {
        await refresh();
        requests.current.delete(key);
      } catch {
        setCheckoutError(
          "Order placed, but the cart could not refresh. Reload the page."
        );
      }
    });
  }

  if (loading) return <p>Loading your cart...Please wait :3...</p>;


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

          <p>Your cart is empty. Remember, you're not you when you're hungry!</p>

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
          busy={busy}
          increment={(id) => runAction(() => increment(id))}
          decrement={(id) => runAction(() => decrement(id))}
          remove={(id) => runAction(() => remove(id))}
          checkout={checkout}
        />
      ))}
    </div>
  );
}

//these functions are for the cart, where the user can edit their orders, such as adding, reducing, deleting their orders
function VendorCart({
  items,
  busy,
  increment,
  decrement,
  remove,
  checkout,
}) {
  const [orderType, setOrderType] = useState("pickup");
  const [address, setAddress] = useState("");

  const cartId = items[0].cart_id;

  const subtotal = items.reduce(
    (sum, item) => sum + Number(item.subtotal),
    0
  );

  //if any og the ietms are undavaiblble, the user will be notified if the saif item is unavaible
  const unavailable = items.some(
    (item) => item.is_available === false
  );

  //this is the html part of the Cart page, so the styles of the page is determiend here
  return (
    <section class="card flex flex-col gap-4 p-5">
      <h2 class="text-2xl">{items[0].vendor_name}</h2>

      {items.map((item) => (
        <div
          key={item.cart_item_id}
          class="border-ui-3 flex items-center gap-3 border-b pb-4"
        >
          {item.image && (
            <img
              src={item.image}
              alt=""
              class="h-20 w-20 shrink-0 rounded-xl object-cover"
            />
          )}

          <div class="min-w-0 flex-1">
            <h3 class="break-words text-lg">
              {item.food_name}
            </h3>

            <p class="text-tx-2 text-sm tabular-nums">
              {money(item.price)} each
            </p>

            {item.is_available === false && (
              <p class="text-re text-sm">Unavailable</p>
            )}

            <div class="mt-2 flex flex-wrap items-center gap-2">
              <Button
                variant="secondary"
                class="h-8 w-8 p-0"
                disabled={busy}
                aria-label={`Remove one ${item.food_name}`}
                onClick={() => decrement(item.item_id)}
              >
                <Minus size={16} />
              </Button>

              <span class="text-sm tabular-nums">
                {item.quantity}
              </span>

              <Button
                variant="secondary"
                class="h-8 w-8 p-0"
                disabled={
                  busy || item.is_available === false
                }
                aria-label={`Add one ${item.food_name}`}
                onClick={() => increment(item.item_id)}
              >
                <Plus size={16} />
              </Button>

              <span class="ml-auto font-medium tabular-nums">
                {money(item.subtotal)}
              </span>
            </div>
          </div>

          <Button
            variant="secondary"
            class="text-re h-8 w-8 p-0"
            disabled={busy}
            aria-label={`Remove ${item.food_name} from cart`}
            onClick={() => remove(item.cart_item_id)}
          >
            <Trash2 size={16} />
          </Button>
        </div>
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
          onChange={(event) =>
            setOrderType(event.currentTarget.value)
          }
        />

        {orderType === "delivery" && (
          <TextArea
            id={`address-${cartId}`}
            label="Delivery address"
            rows={3}
            value={address}
            onInput={(event) =>
              setAddress(event.currentTarget.value)
            }
          />
        )}
      </fieldset>

      {unavailable && (
        <p class="text-re text-sm">
          Remove unavailable items before checkout.
        </p>
      )}

      <div class="flex justify-between border-t border-ui-3 pt-4 text-lg font-bold">
        <span>Subtotal</span>

        <span class="tabular-nums">
          {money(subtotal)}
        </span>
      </div>

      <Button
        disabled={
          busy ||
          unavailable ||
          (orderType === "delivery" && !address.trim())
        }
        onClick={() =>
          checkout(
            items,
            orderType,
            orderType === "delivery" ? address.trim() : ""
          )
        }
      >
        {busy ? "Please wait..." : "Place Order"}
      </Button>
    </section>
  );
}
