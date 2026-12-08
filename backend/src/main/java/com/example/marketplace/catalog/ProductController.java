package com.example.marketplace.catalog;

import com.example.marketplace.api.ApiException;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/v1/products")
public class ProductController {
    private final ProductCatalog catalog;

    public ProductController(ProductCatalog catalog) {
        this.catalog = catalog;
    }

    @GetMapping
    public ProductListResponse listProducts(@RequestParam(required = false) String q) {
        if (q != null && q.length() > 100) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_QUERY", "Search query must be at most 100 characters");
        }
        List<Product> products = catalog.search(q);
        return new ProductListResponse(products, products.size());
    }

    @GetMapping("/{productId}")
    public Product getProduct(@PathVariable String productId) {
        return catalog.getById(productId);
    }

    public record ProductListResponse(List<Product> items, int count) {
    }
}
