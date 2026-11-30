package ru.pdval.bubooshka.mapper;

import org.mapstruct.Named;
import org.springframework.stereotype.Component;

import lombok.RequiredArgsConstructor;
import ru.pdval.bubooshka.entity.Category;
import ru.pdval.bubooshka.entity.Product;
import ru.pdval.bubooshka.entity.Shop;
import ru.pdval.bubooshka.exception.NotFoundException;
import ru.pdval.bubooshka.repository.CategoryRepository;
import ru.pdval.bubooshka.repository.ProductRepository;
import ru.pdval.bubooshka.repository.ShopRepository;

@Component
@RequiredArgsConstructor
public class EntityReferences {

    private final CategoryRepository categoryRepository;
    private final ShopRepository shopRepository;
    private final ProductRepository productRepository;

    @Named("categoryRef")
    public Category category(Long id) {
        if (id == null) {
            return null;
        }
        return categoryRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Category", id));
    }

    @Named("shopRef")
    public Shop shop(Long id) {
        if (id == null) {
            return null;
        }
        return shopRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Shop", id));
    }

    @Named("productRef")
    public Product product(Long id) {
        if (id == null) {
            return null;
        }
        return productRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Product", id));
    }
}
