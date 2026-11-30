package ru.pdval.bubooshka.service;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.validation.annotation.Validated;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import ru.pdval.bubooshka.dto.ShopDto;
import ru.pdval.bubooshka.entity.Shop;
import ru.pdval.bubooshka.exception.NotFoundException;
import ru.pdval.bubooshka.mapper.ShopMapper;
import ru.pdval.bubooshka.repository.ShopRepository;

@Service
@Validated
@RequiredArgsConstructor
public class ShopService {

    private final ShopRepository repository;
    private final ShopMapper mapper;

    @Transactional(readOnly = true)
    public Page<ShopDto> findAll(Pageable pageable) {
        return repository.findAll(pageable).map(mapper::toDto);
    }

    @Transactional
    public ShopDto save(@Valid ShopDto dto) {
        Shop entity;
        if (dto.id() == null) {
            entity = mapper.toEntity(dto);
        } else {
            entity = repository.findById(dto.id())
                    .orElseThrow(() -> new NotFoundException("Shop", dto.id()));
            mapper.update(dto, entity);
        }
        return mapper.toDto(repository.save(entity));
    }

    @Transactional
    public void delete(Long id) {
        if (!repository.existsById(id)) {
            throw new NotFoundException("Shop", id);
        }
        repository.deleteById(id);
    }
}
