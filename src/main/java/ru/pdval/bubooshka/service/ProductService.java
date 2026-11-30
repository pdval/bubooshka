package ru.pdval.bubooshka.service;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.validation.annotation.Validated;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import ru.pdval.bubooshka.dto.ProductDto;
import ru.pdval.bubooshka.entity.Product;
import ru.pdval.bubooshka.exception.NotFoundException;
import ru.pdval.bubooshka.mapper.ProductMapper;
import ru.pdval.bubooshka.repository.ProductRepository;

@Service
@Validated
@RequiredArgsConstructor
public class ProductService {

    private final ProductRepository repository;
    private final ProductMapper mapper;

    @Transactional(readOnly = true)
    public Page<ProductDto> findAll(Pageable pageable) {
        return repository.findAll(pageable).map(mapper::toDto);
    }

    @Transactional
    public ProductDto save(@Valid ProductDto dto) {
        Product entity;
        if (dto.id() == null) {
            entity = mapper.toEntity(dto);
        } else {
            entity = repository.findById(dto.id())
                    .orElseThrow(() -> new NotFoundException("Product", dto.id()));
            mapper.update(dto, entity);
        }
        return mapper.toDto(repository.save(entity));
    }

    @Transactional
    public void delete(Long id) {
        if (!repository.existsById(id)) {
            throw new NotFoundException("Product", id);
        }
        repository.deleteById(id);
    }
}
