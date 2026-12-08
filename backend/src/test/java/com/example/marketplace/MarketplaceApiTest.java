package com.example.marketplace;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.is;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class MarketplaceApiTest {
    @Autowired
    private MockMvc mvc;

    @Test
    void catalogCanBeBrowsedSearchedAndViewed() throws Exception {
        mvc.perform(get("/api/v1/products"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.count", is(8)))
                .andExpect(jsonPath("$.items", hasSize(8)));

        mvc.perform(get("/api/v1/products").param("q", "  cotton  "))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.count", is(2)));

        mvc.perform(get("/api/v1/products").param("q", "no matching item"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items", hasSize(0)));

        mvc.perform(get("/api/v1/products/p-1001"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name", is("Everyday Cotton Kurta")))
                .andExpect(jsonPath("$.currency", is("INR")));
    }

    @Test
    void cartCanBeChangedCheckedOutAndClearedUsingServerPrices() throws Exception {
        String cartId = createCart();

        mvc.perform(post("/api/v1/carts/{cartId}/items", cartId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"productId\":\"p-1001\",\"quantity\":2,\"unitPrice\":0.01}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items", hasSize(1)))
                .andExpect(jsonPath("$.items[0].quantity", is(2)))
                .andExpect(jsonPath("$.subtotal.amount", is("1198.00")));

        mvc.perform(patch("/api/v1/carts/{cartId}/items/p-1001", cartId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"quantity\":1}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.subtotal.amount", is("599.00")));

        mvc.perform(post("/api/v1/carts/{cartId}/items", cartId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"productId\":\"p-1002\",\"quantity\":1}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.subtotal.amount", is("948.00")));

        mvc.perform(delete("/api/v1/carts/{cartId}/items/p-1002", cartId))
                .andExpect(status().isNoContent());

        mvc.perform(get("/api/v1/carts/{cartId}", cartId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items", hasSize(1)))
                .andExpect(jsonPath("$.subtotal.amount", is("599.00")));

        mvc.perform(post("/api/v1/carts/{cartId}/checkout", cartId))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status", is("SIMULATED")))
                .andExpect(jsonPath("$.items", hasSize(1)))
                .andExpect(jsonPath("$.subtotal.amount", is("599.00")));

        mvc.perform(get("/api/v1/carts/{cartId}", cartId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items", hasSize(0)))
                .andExpect(jsonPath("$.subtotal.amount", is("0")));
    }

    @Test
    void cartRejectsInvalidQuantitiesAndEmptyCheckout() throws Exception {
        String cartId = createCart();

        mvc.perform(post("/api/v1/carts/{cartId}/items", cartId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"productId\":\"p-1001\",\"quantity\":0}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code", is("INVALID_REQUEST")));

        mvc.perform(post("/api/v1/carts/{cartId}/checkout", cartId))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code", is("CART_EMPTY")));

        mvc.perform(delete("/api/v1/carts/{cartId}/items/p-1001", cartId))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code", is("CART_ITEM_NOT_FOUND")));
    }

    @Test
    void localFrontendOriginIsAllowedByCors() throws Exception {
        mvc.perform(options("/api/v1/products")
                        .header("Origin", "http://localhost:5173")
                        .header("Access-Control-Request-Method", "GET"))
                .andExpect(status().isOk())
                .andExpect(header().string("Access-Control-Allow-Origin", "http://localhost:5173"));
    }

    private String createCart() throws Exception {
        MvcResult result = mvc.perform(post("/api/v1/carts"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.items", hasSize(0)))
                .andReturn();
        String body = result.getResponse().getContentAsString();
        return com.jayway.jsonpath.JsonPath.read(body, "$.cartId");
    }
}
