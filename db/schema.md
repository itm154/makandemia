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
| `vendor_id`            | `uuid`            |             |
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
| `item_id`        | `uuid`    |             |
| `quantity`       | `int4`    |             |
| `unit_price`     | `numeric` |             |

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

### `riders`

| Policy                         | Command | Roles         | Action     | USING                                                                                     | WITH CHECK                                                                                |
| ------------------------------ | ------- | ------------- | ---------- | ----------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| `riders_delete_admin`          | DELETE  | authenticated | PERMISSIVE | `is_admin()`                                                                              | —                                                                                         |
| `riders_insert_rider_or_admin` | INSERT  | authenticated | PERMISSIVE | —                                                                                         | `(((auth.uid() = user_id) AND (current_user_role() = 'rider'::user_role)) OR is_admin())` |
| `riders_select_own_or_admin`   | SELECT  | authenticated | PERMISSIVE | `((auth.uid() = user_id) OR is_admin())`                                                  | —                                                                                         |
| `riders_update_own_or_admin`   | UPDATE  | authenticated | PERMISSIVE | `(((auth.uid() = user_id) AND (current_user_role() = 'rider'::user_role)) OR is_admin())` | `(((auth.uid() = user_id) AND (current_user_role() = 'rider'::user_role)) OR is_admin())` |

### `vendor_timeslots`

| Policy                                   | Command | Roles         | Action     | USING                                                                                      | WITH CHECK                                                                                 |
| ---------------------------------------- | ------- | ------------- | ---------- | ------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------ |
| `vendor_timeslots_select_public`         | SELECT  | public        | PERMISSIVE | `true`                                                                                     | —                                                                                          |
| `vendor_timeslots_write_vendor_or_admin` | ALL     | authenticated | PERMISSIVE | `((owns_vendor(vendor_id) AND (current_user_role() = 'vendor'::user_role)) OR is_admin())` | `((owns_vendor(vendor_id) AND (current_user_role() = 'vendor'::user_role)) OR is_admin())` |

### `food_items`

| Policy                             | Command | Roles         | Action     | USING                                                                                      | WITH CHECK                                                                                 |
| ---------------------------------- | ------- | ------------- | ---------- | ------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------ |
| `food_items_select_public`         | SELECT  | public        | PERMISSIVE | `true`                                                                                     | —                                                                                          |
| `food_items_write_vendor_or_admin` | ALL     | authenticated | PERMISSIVE | `((owns_vendor(vendor_id) AND (current_user_role() = 'vendor'::user_role)) OR is_admin())` | `((owns_vendor(vendor_id) AND (current_user_role() = 'vendor'::user_role)) OR is_admin())` |

### `carts`

| Policy                   | Command | Roles         | Action     | USING                                    | WITH CHECK                               |
| ------------------------ | ------- | ------------- | ---------- | ---------------------------------------- | ---------------------------------------- |
| `carts_all_own_or_admin` | ALL     | authenticated | PERMISSIVE | `((auth.uid() = user_id) OR is_admin())` | `((auth.uid() = user_id) OR is_admin())` |

### `transactions`

| Policy                             | Command | Roles         | Action     | USING                                                                                                                                                                                                                                                                                                                                           | WITH CHECK                                                                  |
| ---------------------------------- | ------- | ------------- | ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| `transactions_delete_admin`        | DELETE  | authenticated | PERMISSIVE | `is_admin()`                                                                                                                                                                                                                                                                                                                                    | —                                                                           |
| `transactions_insert_own_or_admin` | INSERT  | authenticated | PERMISSIVE | —                                                                                                                                                                                                                                                                                                                                               | `((auth.uid() = user_id) OR is_admin())`                                    |
| `transactions_select_scoped`       | SELECT  | authenticated | PERMISSIVE | `((auth.uid() = user_id) OR owns_vendor(vendor_id) OR (rider_id = current_rider_id()) OR ((current_user_role() = 'rider'::user_role) AND (order_type = 'delivery'::order_type) AND (rider_id IS NULL) AND (order_status = ANY (ARRAY['confirmed'::order_status, 'preparing'::order_status, 'ready_for_pickup'::order_status]))) OR is_admin())` | —                                                                           |
| `transactions_update_scoped`       | UPDATE  | authenticated | PERMISSIVE | `(owns_vendor(vendor_id) OR (rider_id = current_rider_id()) OR is_admin())`                                                                                                                                                                                                                                                                     | `(owns_vendor(vendor_id) OR (rider_id = current_rider_id()) OR is_admin())` |

### `vendors`

| Policy                           | Command | Roles         | Action     | USING                                                                                      | WITH CHECK                                                                                 |
| -------------------------------- | ------- | ------------- | ---------- | ------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------ |
| `vendors_delete_own_or_admin`    | DELETE  | authenticated | PERMISSIVE | `(((auth.uid() = user_id) AND (current_user_role() = 'vendor'::user_role)) OR is_admin())` | —                                                                                          |
| `vendors_insert_vendor_or_admin` | INSERT  | authenticated | PERMISSIVE | —                                                                                          | `(((auth.uid() = user_id) AND (current_user_role() = 'vendor'::user_role)) OR is_admin())` |
| `vendors_select_public`          | SELECT  | public        | PERMISSIVE | `true`                                                                                     | —                                                                                          |
| `vendors_update_own_or_admin`    | UPDATE  | authenticated | PERMISSIVE | `(((auth.uid() = user_id) AND (current_user_role() = 'vendor'::user_role)) OR is_admin())` | `(((auth.uid() = user_id) AND (current_user_role() = 'vendor'::user_role)) OR is_admin())` |

### `transaction_items`

| Policy                                  | Command | Roles         | Action     | USING                                                                                                           | WITH CHECK                                                                                                                                     |
| --------------------------------------- | ------- | ------------- | ---------- | --------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `transaction_items_delete_admin`        | DELETE  | authenticated | PERMISSIVE | `is_admin()`                                                                                                    | —                                                                                                                                              |
| `transaction_items_insert_own_or_admin` | INSERT  | authenticated | PERMISSIVE | —                                                                                                               | `((EXISTS ( SELECT 1    FROM transactions t   WHERE ((t.id = transaction_items.transaction_id) AND (t.user_id = auth.uid())))) OR is_admin())` |
| `transaction_items_select_scoped`       | SELECT  | authenticated | PERMISSIVE | `((EXISTS ( SELECT 1    FROM transactions t   WHERE (t.id = transaction_items.transaction_id))) OR is_admin())` | —                                                                                                                                              |
| `transaction_items_update_admin`        | UPDATE  | authenticated | PERMISSIVE | `is_admin()`                                                                                                    | `is_admin()`                                                                                                                                   |

### `cart_items`

| Policy                        | Command | Roles         | Action     | USING                                | WITH CHECK                           |
| ----------------------------- | ------- | ------------- | ---------- | ------------------------------------ | ------------------------------------ |
| `cart_items_all_own_or_admin` | ALL     | authenticated | PERMISSIVE | `(owns_cart(cart_id) OR is_admin())` | `(owns_cart(cart_id) OR is_admin())` |

### `profiles`

| Policy                         | Command | Roles         | Action     | USING                               | WITH CHECK                          |
| ------------------------------ | ------- | ------------- | ---------- | ----------------------------------- | ----------------------------------- |
| `profiles_insert_own`          | INSERT  | authenticated | PERMISSIVE | —                                   | `((auth.uid() = id) OR is_admin())` |
| `profiles_select_public`       | SELECT  | public        | PERMISSIVE | `true`                              | —                                   |
| `profiles_update_own_or_admin` | UPDATE  | authenticated | PERMISSIVE | `((auth.uid() = id) OR is_admin())` | `((auth.uid() = id) OR is_admin())` |
