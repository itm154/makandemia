## Table `profiles`

### Columns

| Name       | Type        | Constraints |
| ---------- | ----------- | ----------- |
| `id`       | `uuid`      | Primary     |
| `username` | `text`      | Unique      |
| `role`     | `user_role` |             |
| `address`  | `text`      | Nullable    |

## Table `vendors`

### Columns

| Name       | Type   | Constraints |
| ---------- | ------ | ----------- |
| `id`       | `uuid` | Primary     |
| `user_id`  | `uuid` | Unique      |
| `name`     | `text` |             |
| `address`  | `text` |             |
| `category` | `text` | Nullable    |
| `images`   | `text` | Nullable    |

## Table `riders`

### Columns

| Name      | Type           | Constraints |
| --------- | -------------- | ----------- |
| `id`      | `uuid`         | Primary     |
| `user_id` | `uuid`         | Unique      |
| `status`  | `rider_status` |             |

## Table `vendor_timeslots`

### Columns

| Name         | Type   | Constraints |
| ------------ | ------ | ----------- |
| `id`         | `uuid` | Primary     |
| `vendor_id`  | `uuid` |             |
| `slot_date`  | `date` |             |
| `start_time` | `time` |             |
| `end_time`   | `time` |             |
| `max_orders` | `int4` |             |
| `is_active`  | `bool` |             |

## Table `food_items`

### Columns

| Name           | Type      | Constraints |
| -------------- | --------- | ----------- |
| `id`           | `uuid`    | Primary     |
| `vendor_id`    | `uuid`    |             |
| `name`         | `text`    |             |
| `category`     | `varchar` | Nullable    |
| `description`  | `text`    | Nullable    |
| `price`        | `numeric` |             |
| `is_available` | `bool`    |             |
| `image`        | `text`    |             |

## Table `carts`

### Columns

| Name         | Type          | Constraints |
| ------------ | ------------- | ----------- |
| `id`         | `uuid`        | Primary     |
| `user_id`    | `uuid`        |             |
| `vendor_id`  | `uuid`        |             |
| `updated_at` | `timestamptz` |             |

## Table `cart_items`

### Columns

| Name       | Type   | Constraints |
| ---------- | ------ | ----------- |
| `id`       | `uuid` | Primary     |
| `cart_id`  | `uuid` |             |
| `item_id`  | `uuid` |             |
| `quantity` | `int4` |             |

## Table `transactions`

### Columns

| Name                   | Type              | Constraints |
| ---------------------- | ----------------- | ----------- |
| `id`                   | `uuid`            | Primary     |
| `user_id`              | `uuid`            |             |
| `vendor_id`            | `uuid`            | Nullable    |
| `rider_id`             | `uuid`            | Nullable    |
| `timeslot_id`          | `uuid`            | Nullable    |
| `order_type`           | `order_type`      |             |
| `scheduling_type`      | `scheduling_type` |             |
| `delivery_address`     | `text`            | Nullable    |
| `transaction_datetime` | `timestamptz`     |             |
| `subtotal`             | `numeric`         |             |
| `discount_amount`      | `numeric`         |             |
| `total_amount`         | `numeric`         |             |
| `payment_method`       | `payment_method`  | Nullable    |
| `payment_status`       | `payment_status`  |             |
| `order_status`         | `order_status`    |             |

## Table `transaction_items`

### Columns

| Name             | Type      | Constraints |
| ---------------- | --------- | ----------- |
| `id`             | `uuid`    | Primary     |
| `transaction_id` | `uuid`    |             |
| `item_id`        | `uuid`    | Nullable    |
| `quantity`       | `int4`    |             |
| `unit_price`     | `numeric` |             |

## Table `receipts`

### Columns

| Name             | Type          | Constraints |
| ---------------- | ------------- | ----------- |
| `id`             | `uuid`        | Primary     |
| `transaction_id` | `uuid`        | Unique      |
| `receipt_number` | `int8`        | Unique      |
| `issued_at`      | `timestamptz` |             |

## Custom Types / Enums

### `user_role`

`customer` | `vendor` | `rider` | `administrator`

### `rider_status`

`offline` | `available` | `busy` | `suspended`

### `order_type`

`delivery` | `pickup`

### `scheduling_type`

`asap` | `scheduled`

### `payment_status`

`pending` | `paid` | `failed` | `refunded`

### `payment_method`

`cod` | `online_banking`

### `order_status`

`pending` | `confirmed` | `preparing` | `ready_for_pickup` | `out_for_delivery`
| `completed` | `cancelled`

## RLS Policies

### `profiles`

| Policy                   | Command | Roles         | Action     | USING               | WITH CHECK                                                     |
| ------------------------ | ------- | ------------- | ---------- | ------------------- | -------------------------------------------------------------- |
| `profiles_select_public` | SELECT  | public        | PERMISSIVE | `true`              | —                                                              |
| `profiles_insert_own`    | INSERT  | authenticated | PERMISSIVE | —                   | `((auth.uid() = id) AND (role <> 'administrator'::user_role))` |
| `profiles_update_own`    | UPDATE  | authenticated | PERMISSIVE | `(auth.uid() = id)` | `((auth.uid() = id) AND (role <> 'administrator'::user_role))` |
| `profiles_delete_admin`  | DELETE  | authenticated | PERMISSIVE | `is_admin()`        | —                                                              |

### `vendors`

| Policy                        | Command | Roles         | Action     | USING                                                                                      | WITH CHECK                                                                 |
| ----------------------------- | ------- | ------------- | ---------- | ------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------- |
| `vendors_select_public`       | SELECT  | public        | PERMISSIVE | `true`                                                                                     | —                                                                          |
| `vendors_insert_vendor`       | INSERT  | authenticated | PERMISSIVE | —                                                                                          | `((auth.uid() = user_id) AND (current_user_role() = 'vendor'::user_role))` |
| `vendors_update_own`          | UPDATE  | authenticated | PERMISSIVE | `((auth.uid() = user_id) AND (current_user_role() = 'vendor'::user_role))`                 | `((auth.uid() = user_id) AND (current_user_role() = 'vendor'::user_role))` |
| `vendors_delete_own_or_admin` | DELETE  | authenticated | PERMISSIVE | `(((auth.uid() = user_id) AND (current_user_role() = 'vendor'::user_role)) OR is_admin())` | —                                                                          |

### `riders`

| Policy                       | Command | Roles         | Action     | USING                                                                     | WITH CHECK                                                                |
| ---------------------------- | ------- | ------------- | ---------- | ------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| `riders_select_own_or_admin` | SELECT  | authenticated | PERMISSIVE | `((auth.uid() = user_id) OR is_admin())`                                  | —                                                                         |
| `riders_insert_rider`        | INSERT  | authenticated | PERMISSIVE | —                                                                         | `((auth.uid() = user_id) AND (current_user_role() = 'rider'::user_role))` |
| `riders_update_own`          | UPDATE  | authenticated | PERMISSIVE | `((auth.uid() = user_id) AND (current_user_role() = 'rider'::user_role))` | `((auth.uid() = user_id) AND (current_user_role() = 'rider'::user_role))` |
| `riders_delete_admin`        | DELETE  | authenticated | PERMISSIVE | `is_admin()`                                                              | —                                                                         |

### `vendor_timeslots`

| Policy                                    | Command | Roles         | Action     | USING                                                                                      | WITH CHECK                                                                 |
| ----------------------------------------- | ------- | ------------- | ---------- | ------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------- |
| `vendor_timeslots_select_public`          | SELECT  | public        | PERMISSIVE | `true`                                                                                     | —                                                                          |
| `vendor_timeslots_insert_vendor`          | INSERT  | authenticated | PERMISSIVE | —                                                                                          | `(owns_vendor(vendor_id) AND (current_user_role() = 'vendor'::user_role))` |
| `vendor_timeslots_update_vendor`          | UPDATE  | authenticated | PERMISSIVE | `(owns_vendor(vendor_id) AND (current_user_role() = 'vendor'::user_role))`                 | `(owns_vendor(vendor_id) AND (current_user_role() = 'vendor'::user_role))` |
| `vendor_timeslots_delete_vendor_or_admin` | DELETE  | authenticated | PERMISSIVE | `((owns_vendor(vendor_id) AND (current_user_role() = 'vendor'::user_role)) OR is_admin())` | —                                                                          |

### `food_items`

| Policy                              | Command | Roles         | Action     | USING                                                                                      | WITH CHECK                                                                                                                               |
| ----------------------------------- | ------- | ------------- | ---------- | ------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `food_items_select_public`          | SELECT  | public        | PERMISSIVE | `true`                                                                                     | —                                                                                                                                        |
| `food_items_insert_vendor`          | INSERT  | authenticated | PERMISSIVE | —                                                                                          | `((price >= 0) AND (price <= 99999999.99) AND (length(trim(name)) > 0) AND owns_vendor(vendor_id) AND (current_user_role() = 'vendor'))` |
| `food_items_update_vendor`          | UPDATE  | authenticated | PERMISSIVE | `(owns_vendor(vendor_id) AND (current_user_role() = 'vendor'::user_role))`                 | `((price >= 0) AND (price <= 99999999.99) AND (length(trim(name)) > 0) AND owns_vendor(vendor_id) AND (current_user_role() = 'vendor'))` |
| `food_items_delete_vendor_or_admin` | DELETE  | authenticated | PERMISSIVE | `((owns_vendor(vendor_id) AND (current_user_role() = 'vendor'::user_role)) OR is_admin())` | —                                                                                                                                        |

### `carts`

| Policy                      | Command | Roles         | Action     | USING                                    | WITH CHECK               |
| --------------------------- | ------- | ------------- | ---------- | ---------------------------------------- | ------------------------ |
| `carts_select_own_or_admin` | SELECT  | authenticated | PERMISSIVE | `((auth.uid() = user_id) OR is_admin())` | —                        |
| `carts_insert_own`          | INSERT  | authenticated | PERMISSIVE | —                                        | `(auth.uid() = user_id)` |
| `carts_update_own`          | UPDATE  | authenticated | PERMISSIVE | `(auth.uid() = user_id)`                 | `(auth.uid() = user_id)` |
| `carts_delete_own_or_admin` | DELETE  | authenticated | PERMISSIVE | `((auth.uid() = user_id) OR is_admin())` | —                        |

### `cart_items`

| Policy                           | Command | Roles         | Action     | USING                                | WITH CHECK                                                                                                                                                                                      |
| -------------------------------- | ------- | ------------- | ---------- | ------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `cart_items_select_own_or_admin` | SELECT  | authenticated | PERMISSIVE | `(owns_cart(cart_id) OR is_admin())` | —                                                                                                                                                                                               |
| `cart_items_insert_own`          | INSERT  | authenticated | PERMISSIVE | —                                    | `(quantity > 0 AND EXISTS (SELECT 1 FROM carts c JOIN food_items f ON f.vendor_id = c.vendor_id WHERE c.id = cart_id AND c.user_id = auth.uid() AND f.id = item_id AND f.is_available = true))` |
| `cart_items_update_own`          | UPDATE  | authenticated | PERMISSIVE | `owns_cart(cart_id)`                 | `(quantity > 0 AND EXISTS (SELECT 1 FROM carts c JOIN food_items f ON f.vendor_id = c.vendor_id WHERE c.id = cart_id AND c.user_id = auth.uid() AND f.id = item_id AND f.is_available = true))` |
| `cart_items_delete_own_or_admin` | DELETE  | authenticated | PERMISSIVE | `(owns_cart(cart_id) OR is_admin())` | —                                                                                                                                                                                               |

### `transactions`

| Policy                       | Command | Roles         | Action     | USING                                                                                                                                                                                                                                                                                                                                           | WITH CHECK                                                                                 |
| ---------------------------- | ------- | ------------- | ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `transactions_select_scoped` | SELECT  | authenticated | PERMISSIVE | `((auth.uid() = user_id) OR owns_vendor(vendor_id) OR (rider_id = current_rider_id()) OR ((current_user_role() = 'rider'::user_role) AND (order_type = 'delivery'::order_type) AND (rider_id IS NULL) AND (order_status = ANY (ARRAY['confirmed'::order_status, 'preparing'::order_status, 'ready_for_pickup'::order_status]))) OR is_admin())` | —                                                                                          |
| `transactions_insert_own`    | INSERT  | authenticated | PERMISSIVE | —                                                                                                                                                                                                                                                                                                                                               | `((auth.uid() = user_id) AND (payment_status = 'pending') AND (order_status = 'pending'))` |
| `transactions_update_scoped` | UPDATE  | authenticated | PERMISSIVE | `(owns_vendor(vendor_id) OR (rider_id = current_rider_id()))`                                                                                                                                                                                                                                                                                   | `(owns_vendor(vendor_id) OR (rider_id = current_rider_id()))`                              |
| `transactions_delete_admin`  | DELETE  | authenticated | PERMISSIVE | `is_admin()`                                                                                                                                                                                                                                                                                                                                    | —                                                                                          |

### `transaction_items`

| Policy                            | Command | Roles         | Action     | USING                                                                                                      | WITH CHECK                                                                                                                                        |
| --------------------------------- | ------- | ------------- | ---------- | ---------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `transaction_items_select_scoped` | SELECT  | authenticated | PERMISSIVE | `((EXISTS ( SELECT 1 FROM transactions t WHERE (t.id = transaction_items.transaction_id))) OR is_admin())` | —                                                                                                                                                 |
| `transaction_items_insert_own`    | INSERT  | authenticated | PERMISSIVE | —                                                                                                          | `(EXISTS (SELECT 1 FROM transactions t WHERE t.id = transaction_items.transaction_id AND t.user_id = auth.uid() AND t.order_status = 'pending'))` |
| `transaction_items_delete_admin`  | DELETE  | authenticated | PERMISSIVE | `is_admin()`                                                                                               | —                                                                                                                                                 |

### `receipts`

| Policy                        | Command | Roles         | Action     | USING                                                                                                           | WITH CHECK |
| ----------------------------- | ------- | ------------- | ---------- | --------------------------------------------------------------------------------------------------------------- | ---------- |
| `Customers view own receipts` | SELECT  | authenticated | PERMISSIVE | `(EXISTS (SELECT 1 FROM transactions t WHERE ((t.id = receipts.transaction_id) AND (t.user_id = auth.uid()))))` | —          |
