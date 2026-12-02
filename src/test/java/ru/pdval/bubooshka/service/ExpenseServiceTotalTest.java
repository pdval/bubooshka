package ru.pdval.bubooshka.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.util.List;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import ru.pdval.bubooshka.dto.ExpenseFilter;
import ru.pdval.bubooshka.dto.ExpenseTotalDto;
import ru.pdval.bubooshka.exception.NotFoundException;
import ru.pdval.bubooshka.mapper.ExpenseMapper;
import ru.pdval.bubooshka.repository.CategoryRepository;
import ru.pdval.bubooshka.repository.ExpenseRepository;

@ExtendWith(MockitoExtension.class)
class ExpenseServiceTotalTest {

    @Mock
    private ExpenseRepository repository;

    @Mock
    private CategoryRepository categoryRepository;

    @Mock
    private ExpenseMapper mapper;

    @InjectMocks
    private ExpenseService service;

    @Test
    void totalIncludesSubcategories() {
        ExpenseFilter filter = new ExpenseFilter(null, null, 1L, null, null);
        when(categoryRepository.findSubtreeIds(1L)).thenReturn(List.of(1L, 2L, 3L));
        when(repository.sumTotal(filter, List.of(1L, 2L, 3L))).thenReturn(new BigDecimal("150.00"));

        ExpenseTotalDto result = service.total(filter);

        assertThat(result.total()).isEqualByComparingTo("150.00");
        verify(repository).sumTotal(filter, List.of(1L, 2L, 3L));
    }

    @Test
    void totalWithoutCategoryDoesNotRestrictCategories() {
        ExpenseFilter filter = new ExpenseFilter(null, null, null, 2L, null);
        when(repository.sumTotal(filter, null)).thenReturn(BigDecimal.TEN);

        ExpenseTotalDto result = service.total(filter);

        assertThat(result.total()).isEqualByComparingTo("10");
        verifyNoInteractions(categoryRepository);
    }

    @Test
    void totalThrowsNotFoundForUnknownCategory() {
        ExpenseFilter filter = new ExpenseFilter(null, null, 99L, null, null);
        when(categoryRepository.findSubtreeIds(99L)).thenReturn(List.of());

        assertThatThrownBy(() -> service.total(filter))
                .isInstanceOf(NotFoundException.class)
                .hasMessage("Category with id 99 not found");
    }
}
