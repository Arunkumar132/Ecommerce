package com.example.marketplace.catalog;

import com.example.marketplace.api.ApiException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.util.List;
import java.util.Locale;

@Service
public class ProductCatalog {
    private static final List<Product> PRODUCTS = List.of(
            product("p-1001", "Everyday Cotton Kurta", "Soft cotton kurta with a relaxed fit for everyday wear.", "Clothing", "599.00", "kurta"),
            product("p-1002", "Canvas Weekend Tote", "A roomy reusable canvas tote with reinforced handles.", "Accessories", "349.00", "tote"),
            product("p-1003", "Ceramic Breakfast Set", "A simple two-piece glazed ceramic cup and plate set.", "Home", "749.00", "ceramic-set"),
            product("p-1004", "Printed Cushion Cover", "A woven cushion cover with an original geometric print.", "Home", "279.00", "cushion-cover"),
            product("p-1005", "Classic Analog Watch", "Minimal analog watch with an adjustable fabric strap.", "Accessories", "899.00", "analog-watch"),
            product("p-1006", "Daily Essentials Organizer", "Compact zip organizer for travel and daily essentials.", "Accessories", "429.00", "organizer"),
            product("p-1007", "Striped Cotton Bedsheet", "Breathable cotton bedsheet with a clean stripe pattern.", "Home", "1099.00", "bedsheet"),
            product("p-1008", "Lightweight Day Backpack", "Lightweight backpack with a padded sleeve and front pocket.", "Bags", "999.00", "backpack")
    );

    public List<Product> search(String query) {
        if (query == null || query.isBlank()) {
            return PRODUCTS;
        }
        String normalized = query.trim().toLowerCase(Locale.ROOT);
        return PRODUCTS.stream()
                .filter(product -> contains(product.name(), normalized)
                        || contains(product.category(), normalized)
                        || contains(product.description(), normalized))
                .toList();
    }

    public Product getById(String id) {
        return PRODUCTS.stream()
                .filter(product -> product.id().equals(id))
                .findFirst()
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "PRODUCT_NOT_FOUND", "Product was not found"));
    }

    private boolean contains(String value, String query) {
        return value.toLowerCase(Locale.ROOT).contains(query);
    }

    private static Product product(String id, String name, String description, String category, String price, String assetName) {
        return new Product(id, name, description, category, new BigDecimal(price), "INR",
                "/assets/products/" + assetName + ".webp", name);
    }
}
