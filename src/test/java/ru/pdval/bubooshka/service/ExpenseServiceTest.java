package ru.pdval.bubooshka.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentMatchers;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;

import ru.pdval.bubooshka.dto.ExpenseDto;
import ru.pdval.bubooshka.dto.ExpenseFilter;
import ru.pdval.bubooshka.entity.Expense;
import ru.pdval.bubooshka.exception.NotFoundException;
import ru.pdval.bubooshka.mapper.ExpenseMapper;
import ru.pdval.bubooshka.repository.ExpenseRepository;

@ExtendWith(MockitoExtension.class)
class ExpenseServiceTest {

    @Mock
    private ExpenseRepository repository;

    @Mock
    private ExpenseMapper mapper;

    @InjectMocks
    private ExpenseService service;

    @Test
    void findAllAppliesFilterAndMapsResult() {
        Pageable pageable = PageRequest.of(0, 10);
        Expense entity = new Expense();
        ExpenseDto dto = new ExpenseDto(1L, LocalDate.of(2026, 11, 30), "milk", 1L, 2L, 3L,
                new BigDecimal("99.90"), BigDecimal.ONE);
        ExpenseFilter filter = new ExpenseFilter(LocalDate.of(2026, 11, 1), LocalDate.of(2026, 11, 30), 1L, 2L, 3L);
        when(repository.findAll(ArgumentMatchers.<Specification<Expense>>any(), eq(pageable)))
                .thenReturn(new PageImpl<>(List.of(entity), pageable, 1));
        when(mapper.toDto(entity)).thenReturn(dto);

        Page<ExpenseDto> result = service.findAll(filter, pageable);

        assertThat(result.getContent()).containsExactly(dto);
    }

    @Test
    void deleteThrowsWhenExpenseNotFound() {
        when(repository.existsById(5L)).thenReturn(false);

        assertThatThrownBy(() -> service.delete(5L)).isInstanceOf(NotFoundException.class);
        verify(repository, never()).deleteById(any());
    }
}
