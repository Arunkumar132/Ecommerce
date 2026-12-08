package com.example.marketplace;

import com.example.marketplace.api.ApiException;
import com.example.marketplace.cart.CartController;
import com.example.marketplace.cart.CartService;
import com.example.marketplace.catalog.ProductCatalog;
import com.example.marketplace.catalog.ProductController;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class MarketplaceServiceTest {
    private final ProductCatalog catalog = new ProductCatalog();

    @Test
    void catalogSearchMatchesNameCategoryAndDescriptionCaseInsensitively() {
        assertThat(catalog.search("  COTTON "))
                .extracting(product -> product.id())
                .containsExactlyInAnyOrder("p-1001", "p-1007");
        assertThat(catalog.search("bags"))
                .extracting(product -> product.id())
                .containsExactly("p-1008");
        assertThat(catalog.search("reinforced handles"))
                .extracting(product -> product.id())
                .containsExactly("p-1002");
        assertThat(catalog.search("not in this catalog")).isEmpty();
        assertThat(catalog.search(" ")).hasSize(8);
        assertThat(catalog.search(null)).hasSize(8);
    }

    @Test
    void catalogLookupReturnsProductOrStableNotFoundError() {
        assertThat(catalog.getById("p-1001").unitPrice().toPlainString()).isEqualTo("599.00");
        assertThatThrownBy(() -> catalog.getById("missing-product"))
                .isInstanceOfSatisfying(ApiException.class, exception -> {
                    assertThat(exception.getStatus()).isEqualTo(HttpStatus.NOT_FOUND);
                    assertThat(exception.getCode()).isEqualTo("PRODUCT_NOT_FOUND");
                });
    }

    @Test
    void cartMutationsRecalculateSubtotalAndCheckoutClearsOnlyAfterSuccess() {
        CartService service = new CartService(catalog);
        CartService.CartResponse created = service.createCart();

        assertThat(created.items()).isEmpty();
        assertThat(created.subtotal()).isEqualTo(new CartService.Money("0", "INR"));

        service.addItem(created.cartId(), new CartService.AddItemRequest("p-1001", 2));
        service.addItem(created.cartId(), new CartService.AddItemRequest("p-1001", 1));
        CartService.CartResponse added = service.addItem(created.cartId(), new CartService.AddItemRequest("p-1002", 1));
        assertThat(added.items()).extracting(CartService.CartLine::quantity).containsExactlyInAnyOrder(3, 1);
        assertThat(added.subtotal()).isEqualTo(new CartService.Money("2146.00", "INR"));

        CartService.CartResponse changed = service.setQuantity(
                created.cartId(), "p-1001", new CartService.SetQuantityRequest(1));
        assertThat(changed.subtotal()).isEqualTo(new CartService.Money("948.00", "INR"));

        service.removeItem(created.cartId(), "p-1002");
        CartService.CartResponse afterRemoval = service.getCart(created.cartId());
        assertThat(afterRemoval.items()).extracting(CartService.CartLine::productId).containsExactly("p-1001");
        assertThat(afterRemoval.subtotal()).isEqualTo(new CartService.Money("599.00", "INR"));

        CartService.CheckoutConfirmation confirmation = service.checkout(created.cartId());
        assertThat(confirmation.confirmationId()).isNotBlank();
        assertThat(confirmation.status()).isEqualTo("SIMULATED");
        assertThat(confirmation.items()).hasSize(1);
        assertThat(confirmation.subtotal()).isEqualTo(new CartService.Money("599.00", "INR"));
        assertThat(service.getCart(created.cartId()).items()).isEmpty();
        assertThat(service.getCart(created.cartId()).subtotal()).isEqualTo(new CartService.Money("0", "INR"));
        assertApiError(() -> service.checkout(created.cartId()), HttpStatus.CONFLICT, "CART_EMPTY");
    }

    @Test
    void cartRejectsUnknownResourcesAndQuantityOverflowWithoutChangingExistingQuantity() {
        CartService service = new CartService(catalog);
        CartService.CartResponse created = service.createCart();

        assertApiError(() -> service.getCart("not-a-uuid"), HttpStatus.NOT_FOUND, "CART_NOT_FOUND");
        assertApiError(() -> service.addItem(created.cartId(), new CartService.AddItemRequest("missing", 1)),
                HttpStatus.NOT_FOUND, "PRODUCT_NOT_FOUND");
        assertApiError(() -> service.setQuantity(created.cartId(), "p-1001", new CartService.SetQuantityRequest(1)),
                HttpStatus.NOT_FOUND, "CART_ITEM_NOT_FOUND");
        assertApiError(() -> service.removeItem(created.cartId(), "p-1001"),
                HttpStatus.NOT_FOUND, "CART_ITEM_NOT_FOUND");

        service.addItem(created.cartId(), new CartService.AddItemRequest("p-1001", Integer.MAX_VALUE));
        assertApiError(() -> service.addItem(created.cartId(), new CartService.AddItemRequest("p-1001", 1)),
                HttpStatus.UNPROCESSABLE_ENTITY, "TOTAL_OVERFLOW");
        assertThat(service.getCart(created.cartId()).items()).singleElement()
                .extracting(CartService.CartLine::quantity).isEqualTo(Integer.MAX_VALUE);
    }

    @Test
    void controllerUnitsExposeSearchLimitAndSuccessfulSimulatedCheckoutStatus() {
        ProductController products = new ProductController(catalog);
        assertThat(products.listProducts("x".repeat(100)).count()).isZero();
        assertApiError(() -> products.listProducts("x".repeat(101)), HttpStatus.BAD_REQUEST, "INVALID_QUERY");

        CartController carts = new CartController(new CartService(catalog));
        var created = carts.createCart();
        assertThat(created.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        String cartId = created.getBody().cartId();
        carts.addItem(cartId, new CartService.AddItemRequest("p-1001", 1));

        var confirmation = carts.checkout(cartId);
        assertThat(confirmation.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        assertThat(confirmation.getBody().status()).isEqualTo("SIMULATED");
        assertThat(confirmation.getBody().items()).hasSize(1);
    }

    private static void assertApiError(Runnable operation, HttpStatus status, String code) {
        assertThatThrownBy(operation::run)
                .isInstanceOfSatisfying(ApiException.class, exception -> {
                    assertThat(exception.getStatus()).isEqualTo(status);
                    assertThat(exception.getCode()).isEqualTo(code);
                });
    }
}
