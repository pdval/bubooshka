package ru.pdval.bubooshka.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import ru.pdval.bubooshka.entity.Category;

public interface CategoryRepository extends JpaRepository<Category, Long> {
}
