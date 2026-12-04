package ru.pdval.bubooshka.web;

import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.verify;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import ru.pdval.bubooshka.exception.NotFoundException;
import ru.pdval.bubooshka.service.CategoryService;
import ru.pdval.bubooshka.service.ExpenseService;
import ru.pdval.bubooshka.service.ProductService;
import ru.pdval.bubooshka.service.ShopService;

@WebMvcTest({ShopController.class, ProductController.class, CategoryController.class, ExpenseController.class})
class DeleteEndpointsControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private ShopService shopService;

    @MockitoBean
    private ProductService productService;

    @MockitoBean
    private CategoryService categoryService;

    @MockitoBean
    private ExpenseService expenseService;

    @Test
    void deleteShopReturns204() throws Exception {
        mockMvc.perform(delete("/shops/5")).andExpect(status().isNoContent());

        verify(shopService).delete(5L);
    }

    @Test
    void deleteProductReturns204() throws Exception {
        mockMvc.perform(delete("/products/5")).andExpect(status().isNoContent());

        verify(productService).delete(5L);
    }

    @Test
    void deleteCategoryReturns204() throws Exception {
        mockMvc.perform(delete("/categories/5")).andExpect(status().isNoContent());

        verify(categoryService).delete(5L);
    }

    @Test
    void deleteExpenseReturns204() throws Exception {
        mockMvc.perform(delete("/expenses/5")).andExpect(status().isNoContent());

        verify(expenseService).delete(5L);
    }

    @ParameterizedTest
    @ValueSource(strings = {"/shops/5", "/products/5", "/categories/5", "/expenses/5"})
    void deleteUnknownIdReturns404(String path) throws Exception {
        doThrow(new NotFoundException("Entity", 5L)).when(shopService).delete(5L);
        doThrow(new NotFoundException("Entity", 5L)).when(productService).delete(5L);
        doThrow(new NotFoundException("Entity", 5L)).when(categoryService).delete(5L);
        doThrow(new NotFoundException("Entity", 5L)).when(expenseService).delete(5L);

        mockMvc.perform(delete(path))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404));
    }

    @ParameterizedTest
    @ValueSource(strings = {"/shops/5", "/products/5", "/categories/5"})
    void deleteReferencedEntityReturns409(String path) throws Exception {
        doThrow(new DataIntegrityViolationException("fk violation")).when(shopService).delete(5L);
        doThrow(new DataIntegrityViolationException("fk violation")).when(productService).delete(5L);
        doThrow(new DataIntegrityViolationException("fk violation")).when(categoryService).delete(5L);

        mockMvc.perform(delete(path))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409))
                .andExpect(jsonPath("$.title").value("Conflict"));
    }
}
