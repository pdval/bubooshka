package ru.pdval.bubooshka.service;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.validation.annotation.Validated;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import ru.pdval.bubooshka.dto.CategoryDto;
import ru.pdval.bubooshka.entity.Category;
import ru.pdval.bubooshka.exception.NotFoundException;
import ru.pdval.bubooshka.mapper.CategoryMapper;
import ru.pdval.bubooshka.repository.CategoryRepository;

@Service
@Validated
@RequiredArgsConstructor
public class CategoryService {

    private final CategoryRepository repository;
    private final CategoryMapper mapper;

    @Transactional(readOnly = true)
    public Page<CategoryDto> findAll(Pageable pageable) {
        return repository.findAll(pageable).map(mapper::toDto);
    }

    @Transactional
    public CategoryDto save(@Valid CategoryDto dto) {
        Category entity;
        if (dto.id() == null) {
            entity = mapper.toEntity(dto);
        } else {
            entity = repository.findById(dto.id())
                    .orElseThrow(() -> new NotFoundException("Category", dto.id()));
            mapper.update(dto, entity);
        }
        return mapper.toDto(repository.save(entity));
    }

    @Transactional
    public void delete(Long id) {
        if (!repository.existsById(id)) {
            throw new NotFoundException("Category", id);
        }
        repository.deleteById(id);
    }
}
