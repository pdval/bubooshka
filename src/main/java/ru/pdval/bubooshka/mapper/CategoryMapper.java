package ru.pdval.bubooshka.mapper;

import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingTarget;

import ru.pdval.bubooshka.dto.CategoryDto;
import ru.pdval.bubooshka.entity.Category;

@Mapper(componentModel = "spring", uses = EntityReferences.class)
public interface CategoryMapper {

    @Mapping(source = "parent.id", target = "parentId")
    CategoryDto toDto(Category entity);

    @Mapping(target = "id", ignore = true)
    @Mapping(source = "parentId", target = "parent", qualifiedByName = "categoryRef")
    Category toEntity(CategoryDto dto);

    @Mapping(target = "id", ignore = true)
    @Mapping(source = "parentId", target = "parent", qualifiedByName = "categoryRef")
    void update(CategoryDto dto, @MappingTarget Category entity);
}
