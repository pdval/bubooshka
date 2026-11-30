package ru.pdval.bubooshka.mapper;

import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingTarget;

import ru.pdval.bubooshka.dto.ShopDto;
import ru.pdval.bubooshka.entity.Shop;

@Mapper(componentModel = "spring")
public interface ShopMapper {

    ShopDto toDto(Shop entity);

    @Mapping(target = "id", ignore = true)
    Shop toEntity(ShopDto dto);

    @Mapping(target = "id", ignore = true)
    void update(ShopDto dto, @MappingTarget Shop entity);
}
