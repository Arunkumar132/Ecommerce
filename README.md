# Kora Market Prototype

An original-branded marketplace prototype with a React storefront and a Spring Boot mock API. It supports product browsing, search, product details, cart management, and simulated checkout. The catalog and carts use mock/in-memory data; checkout does not take payment or connect to shipping, accounts, or fulfillment services.

## Prerequisites

- Java 17 and Maven for the Spring Boot API.
- Node.js and npm for the React/Vite storefront.

## Run the applications

Start the API in one terminal:

```sh
cd backend
mvn spring-boot:run
```

The API listens on port `8080`. The local React/Vite development origins `http://localhost:5173` and `http://127.0.0.1:5173` are allowed.

In a second terminal, start the storefront:

```sh
cd frontend
npm install
npm run dev
```

Open the local Vite URL printed by the dev server. Requests to `/api` are proxied to Spring Boot on `localhost:8080`.

## Build and test

Check the frontend TypeScript and production bundle:

```sh
cd frontend
npm run build
```

Run the frontend workflow tests:

```sh
cd frontend
npm install
npm run test:run
```

Run the Spring Boot API tests:

```sh
cd backend
mvn test
```

## API

All routes are under `/api/v1`:

- `GET /products?q={query}` lists the seeded catalog or searches product name, category, and description.
- `GET /products/{productId}` returns product details.
- `POST /carts` creates an empty cart.
- `GET /carts/{cartId}` returns its items and server-calculated subtotal.
- `POST /carts/{cartId}/items` adds `{ "productId": "p-1001", "quantity": 1 }`.
- `PATCH /carts/{cartId}/items/{productId}` replaces a line quantity with `{ "quantity": 2 }`.
- `DELETE /carts/{cartId}/items/{productId}` removes an item.
- `POST /carts/{cartId}/checkout` returns a simulated confirmation and clears a non-empty cart.

## Prototype limitations

- The product catalog is a fixed mock fixture; prices use INR and are not live offers or inventory.
- Carts exist only in Spring Boot process memory and are lost when the API restarts. The browser holds its cart ID in memory, so reloading the page starts a new cart.
- Checkout is simulated only: no payment, address, shipping, account, order-management, or fulfillment operation occurs.
- API errors use `{ "code": "...", "message": "..." }`. The prototype has no sign-in or persistent storage and is not a production commerce service.
