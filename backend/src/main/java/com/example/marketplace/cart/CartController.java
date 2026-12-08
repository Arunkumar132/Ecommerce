package com.example.marketplace.cart;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/carts")
public class CartController {
    private final CartService carts;

    public CartController(CartService carts) {
        this.carts = carts;
    }

    @PostMapping
    public ResponseEntity<CartService.CartResponse> createCart() {
        return ResponseEntity.status(HttpStatus.CREATED).body(carts.createCart());
    }

    @GetMapping("/{cartId}")
    public CartService.CartResponse getCart(@PathVariable String cartId) {
        return carts.getCart(cartId);
    }

    @PostMapping("/{cartId}/items")
    public CartService.CartResponse addItem(@PathVariable String cartId,
                                            @Valid @RequestBody CartService.AddItemRequest request) {
        return carts.addItem(cartId, request);
    }

    @PatchMapping("/{cartId}/items/{productId}")
    public CartService.CartResponse setQuantity(@PathVariable String cartId,
                                                @PathVariable String productId,
                                                @Valid @RequestBody CartService.SetQuantityRequest request) {
        return carts.setQuantity(cartId, productId, request);
    }

    @DeleteMapping("/{cartId}/items/{productId}")
    public ResponseEntity<Void> removeItem(@PathVariable String cartId, @PathVariable String productId) {
        carts.removeItem(cartId, productId);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{cartId}/checkout")
    public ResponseEntity<CartService.CheckoutConfirmation> checkout(@PathVariable String cartId) {
        return ResponseEntity.status(HttpStatus.CREATED).body(carts.checkout(cartId));
    }
}
