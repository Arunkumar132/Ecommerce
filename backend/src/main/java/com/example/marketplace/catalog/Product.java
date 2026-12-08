package com.example.marketplace.catalog;

import java.math.BigDecimal;

public record Product(
        String id,
        String name,
        String description,
        String category,
        BigDecimal unitPrice,
        String currency,
        String imageUrl,
        String imageAlt) {
}
