package ru.pdval.bubooshka.repository;

import java.math.BigDecimal;
import java.util.Collection;

import ru.pdval.bubooshka.dto.ExpenseFilter;

public interface ExpenseRepositoryCustom {

    /**
     * Sum of cost * quantity for expenses matching the filter. The categoryId of the filter is ignored:
     * categories are restricted by categoryIds (null means no restriction). Returns zero when nothing matches.
     */
    BigDecimal sumTotal(ExpenseFilter filter, Collection<Long> categoryIds);
}
