# Database Procedures Reference

PostgreSQL / Supabase RPC functions in `schema/procedures/`. Call any function
from the frontend with:

```js
const { data, error } = await supabase.rpc("<function_name>", {/* params */});
```

All functions require an authenticated user (`auth.uid()`) and run with
`SET search_path = ''`.

---

## Setup Order

1. Run [rls.sql](../rls.sql) in the Supabase SQL Editor.
2. Run each file in `schema/procedures/`:
   - [store_listing_functions.sql](./store_listing_functions.sql)
   - [shopping_cart_functions.sql](./shopping_cart_functions.sql)
   - [checkout_functions.sql](./checkout_functions.sql)
   - [order_management_functions.sql](./order_management_functions.sql)

---

## Store Listing ([store_listing_functions.sql](./store_listing_functions.sql))

### `add_food_item`

Creates a menu item for the signed-in vendor.

- **Role:** `vendor` (must own a row in `vendors`)
- **Params:** `p_name TEXT`, `p_price NUMERIC`, `p_category TEXT = NULL`,
  `p_description TEXT = NULL`
- **Returns:** `UUID` (new `food_items.id`)
- **Validation:** non-empty `p_name`, `0 <= p_price <= 99999999.99`,
  `length(p_category) <= 120`

```js
const { data: itemId, error } = await supabase.rpc("add_food_item", {
  p_name: "Nasi Lemak",
  p_price: 12.5,
  p_category: "Malay",
  p_description: "Coconut rice with sambal and fried egg",
});
```

### `get_food_items`

Lists available food items (optionally filtered to one vendor).

- **Role:** any authenticated user
- **Params:** `p_vendor_id UUID = NULL`, `p_include_unavailable BOOLEAN = false`
- **Returns:** table
  `(item_id, vendor_id, vendor_name, food_name, category, description, price, is_available)`
- **Note:** `p_include_unavailable = true` only reveals unavailable items
  belonging to the signed-in vendor.

```js
const { data: items, error } = await supabase.rpc("get_food_items", {
  p_vendor_id: vendorId,
  p_include_unavailable: false,
});
```

### `update_food_item`

Updates an existing food item owned by the signed-in vendor.

- **Role:** `vendor` (must own the item's vendor)
- **Params:** `p_item_id UUID`, `p_name TEXT`, `p_price NUMERIC`,
  `p_category TEXT = NULL`, `p_description TEXT = NULL`,
  `p_is_available BOOLEAN = NULL`
- **Returns:** `UUID` (`food_items.id`)
- **Note:** Omitted `p_category`, `p_description`, and `p_is_available` preserve
  existing values via `COALESCE`.

```js
const { data, error } = await supabase.rpc("update_food_item", {
  p_item_id: itemId,
  p_name: "Nasi Lemak Special",
  p_price: 15.0,
});
```

### `remove_food_item`

Soft-deletes a food item (`is_available = false`) so past order history stays
intact.

- **Role:** `vendor` (must own the item's vendor)
- **Params:** `p_item_id UUID`
- **Returns:** `BOOLEAN` (`true`)

```js
const { error } = await supabase.rpc("remove_food_item", {
  p_item_id: itemId,
});
```

---

## Shopping Cart ([shopping_cart_functions.sql](./shopping_cart_functions.sql))

Requires composite `UNIQUE` constraints on `carts (user_id, vendor_id)` and
`cart_items (cart_id, item_id)` (created idempotently at the top of the file).

### `add_to_cart`

Adds an available item to the user's cart for that item's vendor (creates the
cart if needed, increments quantity if the item is already in the cart).

- **Role:** any authenticated user
- **Params:** `p_item_id UUID`, `p_quantity INT = 1`
- **Returns:** `UUID` (`carts.id`)

```js
const { data: cartId, error } = await supabase.rpc("add_to_cart", {
  p_item_id: itemId,
  p_quantity: 2,
});
```

### `get_cart`

Lists all items across all carts owned by the current user.

- **Role:** any authenticated user
- **Params:** none
- **Returns:** table
  `(cart_id, cart_item_id, item_id, vendor_id, vendor_name, food_name, price, quantity, subtotal)`

```js
const { data: cartItems, error } = await supabase.rpc("get_cart");
```

### `update_cart_quantity`

Sets a cart item's quantity to an absolute positive integer.

- **Role:** cart owner
- **Params:** `p_cart_item_id UUID`, `p_quantity INT`
- **Returns:** `INT` (updated quantity)

```js
const { data: qty, error } = await supabase.rpc("update_cart_quantity", {
  p_cart_item_id: cartItemId,
  p_quantity: 3,
});
```

### `remove_from_cart`

Removes one item row from the user's cart.

- **Role:** cart owner
- **Params:** `p_cart_item_id UUID`
- **Returns:** `BOOLEAN` (`true`)

```js
const { error } = await supabase.rpc("remove_from_cart", {
  p_cart_item_id: cartItemId,
});
```

### `calculate_cart_subtotal`

Computes the current subtotal for one cart using live `food_items.price`.

- **Role:** cart owner
- **Params:** `p_cart_id UUID`
- **Returns:** `NUMERIC`

```js
const { data: subtotal, error } = await supabase.rpc(
  "calculate_cart_subtotal",
  {
    p_cart_id: cartId,
  },
);
```

---

## Checkout ([checkout_functions.sql](./checkout_functions.sql))

Both checkout functions run as `SECURITY DEFINER`, lock the cart and items
(`FOR UPDATE` / `FOR SHARE`), validate item availability, create
`transactions` + `transaction_items`, and clear the cart atomically.

Pass a freshly generated UUID (`crypto.randomUUID()`) as `p_request_id` per
checkout attempt to prevent duplicate orders on retries/double-clicks. Reusing
the same `p_request_id` for a different order raises
`'Request ID already used for a different order'`.

### `checkout_pickup`

- **Role:** cart owner
- **Params:** `p_cart_id UUID`, `p_request_id UUID`
- **Returns:** `UUID` (`transactions.id`)
- **Creates:** `order_type = 'pickup'`, `scheduling_type = 'asap'`,
  `payment_status = 'pending'`, `order_status = 'pending'`

```js
const { data: transactionId, error } = await supabase.rpc("checkout_pickup", {
  p_cart_id: cartId,
  p_request_id: crypto.randomUUID(),
});
```

### `checkout_delivery`

- **Role:** cart owner
- **Params:** `p_cart_id UUID`, `p_request_id UUID`, `p_delivery_address TEXT`
- **Returns:** `UUID` (`transactions.id`)
- **Creates:** `order_type = 'delivery'`, `scheduling_type = 'asap'`,
  `delivery_address`, `payment_status = 'pending'`, `order_status = 'pending'`

```js
const { data: transactionId, error } = await supabase.rpc("checkout_delivery", {
  p_cart_id: cartId,
  p_request_id: crypto.randomUUID(),
  p_delivery_address: "Block A, Room 204",
});
```

### `get_transaction_history`

Lists all orders placed by the current user, newest first.

- **Role:** any authenticated user
- **Params:** none
- **Returns:** table
  `(transaction_id, vendor_name, order_type, transaction_datetime, subtotal, total_amount, payment_status, order_status)`

```js
const { data: orders, error } = await supabase.rpc("get_transaction_history");
```

### `get_transaction_details`

Lists line items for a transaction belonging to the current user.

- **Role:** transaction owner
- **Params:** `p_transaction_id UUID`
- **Returns:** table `(item_id, food_name, quantity, unit_price, subtotal)`

```js
const { data: lines, error } = await supabase.rpc("get_transaction_details", {
  p_transaction_id: transactionId,
});
```

---

## Order Management ([order_management_functions.sql](./order_management_functions.sql))

### `get_vendor_orders`

Lists all orders for the signed-in vendor, newest first.

- **Role:** `vendor` (must own a row in `vendors`)
- **Params:** none
- **Returns:** table
  `(transaction_id, order_type, scheduling_type, transaction_datetime, total_amount, payment_status, order_status)`

```js
const { data: orders, error } = await supabase.rpc("get_vendor_orders");
```

### `get_vendor_order_details`

Lists line items for an order belonging to the signed-in vendor.

- **Role:** `vendor` (must own the order's vendor)
- **Params:** `p_transaction_id UUID`
- **Returns:** table `(item_id, food_name, quantity, unit_price, subtotal)`

```js
const { data: lines, error } = await supabase.rpc("get_vendor_order_details", {
  p_transaction_id: transactionId,
});
```

### `claim_delivery`

Atomically assigns an unassigned delivery order to the signed-in rider
(`SECURITY DEFINER`).

- **Role:** `rider` (must have `profiles.role = 'rider'` and a row in `riders`)
- **Params:** `p_transaction_id UUID`
- **Returns:** `UUID` (`transactions.id`)
- **Requires:** `order_type = 'delivery'`, `rider_id IS NULL`,
  `order_status IN ('confirmed', 'preparing', 'ready_for_pickup')`

```js
const { data: txId, error } = await supabase.rpc("claim_delivery", {
  p_transaction_id: transactionId,
});
```

### `update_order_status`

Advances an order's status according to role and state-machine rules
(`SECURITY DEFINER`).

- **Role:** order's `vendor` (`profiles.role = 'vendor'`) or assigned `rider`
  (`profiles.role = 'rider'`)
- **Params:** `p_transaction_id UUID`, `p_new_status order_status`
- **Returns:** `order_status` (new status; no-op if unchanged)

Allowed transitions:

| Actor          | From               | To                       | Extra condition                                         |
| -------------- | ------------------ | ------------------------ | ------------------------------------------------------- |
| Vendor         | `pending`          | `confirmed`, `cancelled` | —                                                       |
| Vendor         | `confirmed`        | `preparing`, `cancelled` | —                                                       |
| Vendor         | `preparing`        | `ready_for_pickup`       | —                                                       |
| Vendor         | `ready_for_pickup` | `completed`              | `order_type = 'pickup'` and `payment_status = 'paid'`   |
| Assigned rider | `ready_for_pickup` | `out_for_delivery`       | `order_type = 'delivery'`                               |
| Assigned rider | `out_for_delivery` | `completed`              | `order_type = 'delivery'` and `payment_status = 'paid'` |

```js
const { data: newStatus, error } = await supabase.rpc("update_order_status", {
  p_transaction_id: transactionId,
  p_new_status: "confirmed",
});
```

---

## Not Yet Implemented

- `scheduled` checkout (with `vendor_timeslots` capacity checks)
- `payment_status` update flow (required before orders can move to `completed`)
- Delivery fees and discount calculations
