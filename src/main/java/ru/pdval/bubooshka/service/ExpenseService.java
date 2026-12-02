package ru.pdval.bubooshka.service;

import java.util.List;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.validation.annotation.Validated;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import ru.pdval.bubooshka.dto.ExpenseDto;
import ru.pdval.bubooshka.dto.ExpenseFilter;
import ru.pdval.bubooshka.dto.ExpenseTotalDto;
import ru.pdval.bubooshka.entity.Expense;
import ru.pdval.bubooshka.exception.NotFoundException;
import ru.pdval.bubooshka.mapper.ExpenseMapper;
import ru.pdval.bubooshka.repository.CategoryRepository;
import ru.pdval.bubooshka.repository.ExpenseRepository;
import ru.pdval.bubooshka.repository.ExpenseSpecifications;

@Service
@Validated
@RequiredArgsConstructor
public class ExpenseService {

    private final ExpenseRepository repository;
    private final CategoryRepository categoryRepository;
    private final ExpenseMapper mapper;

    @Transactional(readOnly = true)
    public Page<ExpenseDto> findAll(ExpenseFilter filter, Pageable pageable) {
        return repository.findAll(ExpenseSpecifications.byFilter(filter), pageable).map(mapper::toDto);
    }

    /**
     * Total of cost * quantity for the filter. If categoryId is set, expenses of that category
     * and of all its subcategories are included.
     */
    @Transactional(readOnly = true)
    public ExpenseTotalDto total(ExpenseFilter filter) {
        List<Long> categoryIds = null;
        if (filter.categoryId() != null) {
            categoryIds = categoryRepository.findSubtreeIds(filter.categoryId());
            if (categoryIds.isEmpty()) {
                throw new NotFoundException("Category", filter.categoryId());
            }
        }
        return new ExpenseTotalDto(repository.sumTotal(filter, categoryIds));
    }

    @Transactional
    public ExpenseDto save(@Valid ExpenseDto dto) {
        Expense entity;
        if (dto.id() == null) {
            entity = mapper.toEntity(dto);
        } else {
            entity = repository.findById(dto.id())
                    .orElseThrow(() -> new NotFoundException("Expense", dto.id()));
            mapper.update(dto, entity);
        }
        return mapper.toDto(repository.save(entity));
    }

    @Transactional
    public void delete(Long id) {
        if (!repository.existsById(id)) {
            throw new NotFoundException("Expense", id);
        }
        repository.deleteById(id);
    }
}
