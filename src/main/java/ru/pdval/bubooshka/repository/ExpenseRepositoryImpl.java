package ru.pdval.bubooshka.repository;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Collection;
import java.util.List;

import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import jakarta.persistence.criteria.CriteriaBuilder;
import jakarta.persistence.criteria.CriteriaQuery;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import ru.pdval.bubooshka.dto.ExpenseFilter;
import ru.pdval.bubooshka.entity.Expense;

public class ExpenseRepositoryImpl implements ExpenseRepositoryCustom {

    @PersistenceContext
    private EntityManager em;

    @Override
    public BigDecimal sumTotal(ExpenseFilter filter, Collection<Long> categoryIds) {
        CriteriaBuilder cb = em.getCriteriaBuilder();
        CriteriaQuery<BigDecimal> query = cb.createQuery(BigDecimal.class);
        Root<Expense> root = query.from(Expense.class);

        ExpenseFilter withoutCategory = filter == null ? null
                : new ExpenseFilter(filter.dateFrom(), filter.dateTo(), null, filter.shopId(), filter.productId());
        List<Predicate> predicates = new ArrayList<>();
        predicates.add(ExpenseSpecifications.byFilter(withoutCategory).toPredicate(root, query, cb));
        if (categoryIds != null) {
            predicates.add(root.get("category").get("id").in(categoryIds));
        }

        query.select(cb.coalesce(
                cb.sum(cb.prod(root.<BigDecimal>get("cost"), root.<BigDecimal>get("quantity"))),
                BigDecimal.ZERO));
        query.where(predicates.toArray(Predicate[]::new));
        return em.createQuery(query).getSingleResult();
    }
}
