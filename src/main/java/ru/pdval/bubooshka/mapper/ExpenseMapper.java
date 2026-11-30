package ru.pdval.bubooshka.mapper;

import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingTarget;

import ru.pdval.bubooshka.dto.ExpenseDto;
import ru.pdval.bubooshka.entity.Expense;

@Mapper(componentModel = "spring", uses = EntityReferences.class)
public interface ExpenseMapper {

    @Mapping(source = "category.id", target = "categoryId")
    @Mapping(source = "shop.id", target = "shopId")
    @Mapping(source = "product.id", target = "productId")
    ExpenseDto toDto(Expense entity);

    @Mapping(target = "id", ignore = true)
    @Mapping(source = "categoryId", target = "category", qualifiedByName = "categoryRef")
    @Mapping(source = "shopId", target = "shop", qualifiedByName = "shopRef")
    @Mapping(source = "productId", target = "product", qualifiedByName = "productRef")
    Expense toEntity(ExpenseDto dto);

    @Mapping(target = "id", ignore = true)
    @Mapping(source = "categoryId", target = "category", qualifiedByName = "categoryRef")
    @Mapping(source = "shopId", target = "shop", qualifiedByName = "shopRef")
    @Mapping(source = "productId", target = "product", qualifiedByName = "productRef")
    void update(ExpenseDto dto, @MappingTarget Expense entity);
}
