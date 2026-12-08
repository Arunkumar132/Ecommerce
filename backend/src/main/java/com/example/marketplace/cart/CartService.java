package com.example.marketplace.cart;

import com.example.marketplace.api.ApiException;
import com.example.marketplace.catalog.Product;
import com.example.marketplace.catalog.ProductCatalog;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Positive;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class CartService {
    private final ProductCatalog catalog;
    private final Map<UUID, CartState> carts = new ConcurrentHashMap<>();

    public CartService(ProductCatalog catalog) {
        this.catalog = catalog;
    }

    public CartResponse createCart() {
        UUID id = UUID.randomUUID();
        CartState cart = new CartState(id);
        carts.put(id, cart);
        synchronized (cart) {
            return response(cart);
        }
    }

    public CartResponse getCart(String cartId) {
        CartState cart = findCart(cartId);
        synchronized (cart) {
            return response(cart);
        }
    }

    public CartResponse addItem(String cartId, AddItemRequest request) {
        CartState cart = findCart(cartId);
        synchronized (cart) {
            Product product = catalog.getById(request.productId());
            int current = cart.quantities.getOrDefault(product.id(), 0);
            final int updated;
            try {
                updated = Math.addExact(current, request.quantity());
            } catch (ArithmeticException exception) {
                throw new ApiException(HttpStatus.UNPROCESSABLE_ENTITY, "TOTAL_OVERFLOW", "Cart quantity exceeds the supported range");
            }
            cart.quantities.put(product.id(), updated);
            return response(cart);
        }
    }

    public CartResponse setQuantity(String cartId, String productId, SetQuantityRequest request) {
        CartState cart = findCart(cartId);
        synchronized (cart) {
            if (!cart.quantities.containsKey(productId)) {
                throw new ApiException(HttpStatus.NOT_FOUND, "CART_ITEM_NOT_FOUND", "Cart item was not found");
            }
            catalog.getById(productId);
            cart.quantities.put(productId, request.quantity());
            return response(cart);
        }
    }

    public void removeItem(String cartId, String productId) {
        CartState cart = findCart(cartId);
        synchronized (cart) {
            if (cart.quantities.remove(productId) == null) {
                throw new ApiException(HttpStatus.NOT_FOUND, "CART_ITEM_NOT_FOUND", "Cart item was not found");
            }
        }
    }

    public CheckoutConfirmation checkout(String cartId) {
        CartState cart = findCart(cartId);
        synchronized (cart) {
            if (cart.quantities.isEmpty()) {
                throw new ApiException(HttpStatus.CONFLICT, "CART_EMPTY", "Cannot check out an empty cart");
            }
            CartResponse checkedOutCart = response(cart);
            cart.quantities.clear();
            return new CheckoutConfirmation(UUID.randomUUID().toString(), "SIMULATED",
                    checkedOutCart.items(), checkedOutCart.subtotal());
        }
    }

    private CartState findCart(String cartId) {
        try {
            CartState cart = carts.get(UUID.fromString(cartId));
            if (cart == null) {
                throw new ApiException(HttpStatus.NOT_FOUND, "CART_NOT_FOUND", "Cart was not found");
            }
            return cart;
        } catch (IllegalArgumentException exception) {
            throw new ApiException(HttpStatus.NOT_FOUND, "CART_NOT_FOUND", "Cart was not found");
        }
    }

    private CartResponse response(CartState cart) {
        List<CartLine> lines = new ArrayList<>();
        BigDecimal subtotalAmount = BigDecimal.ZERO;
        for (Map.Entry<String, Integer> entry : cart.quantities.entrySet()) {
            Product product = catalog.getById(entry.getKey());
            BigDecimal lineTotal = product.unitPrice().multiply(BigDecimal.valueOf(entry.getValue()));
            subtotalAmount = subtotalAmount.add(lineTotal);
            lines.add(new CartLine(product.id(), product.name(), money(product.unitPrice(), product.currency()),
                    entry.getValue(), money(lineTotal, product.currency())));
        }
        return new CartResponse(cart.id.toString(), List.copyOf(lines), money(subtotalAmount, "INR"));
    }

    private Money money(BigDecimal amount, String currency) {
        return new Money(amount.toPlainString(), currency);
    }

    private static final class CartState {
        private final UUID id;
        private final Map<String, Integer> quantities = new ConcurrentHashMap<>();

        private CartState(UUID id) {
            this.id = id;
        }
    }

    public record AddItemRequest(@NotBlank String productId, @Positive int quantity) {
    }

    public record SetQuantityRequest(@Positive int quantity) {
    }

    public record Money(String amount, String currency) {
    }

    public record CartLine(String productId, String name, Money unitPrice, int quantity, Money lineTotal) {
    }

    public record CartResponse(String cartId, List<CartLine> items, Money subtotal) {
    }

    public record CheckoutConfirmation(String confirmationId, String status, List<CartLine> items, Money subtotal) {
    }
}
