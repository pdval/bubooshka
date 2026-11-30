package ru.pdval.bubooshka.mapper;

import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingTarget;

import ru.pdval.bubooshka.dto.ProductDto;
import ru.pdval.bubooshka.entity.Product;

@Mapper(componentModel = "spring")
public interface ProductMapper {

    ProductDto toDto(Product entity);

    @Mapping(target = "id", ignore = true)
    Product toEntity(ProductDto dto);

    @Mapping(target = "id", ignore = true)
    void update(ProductDto dto, @MappingTarget Product entity);
}
