package ru.pdval.bubooshka.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import ru.pdval.bubooshka.entity.Product;

public interface ProductRepository extends JpaRepository<Product, Long> {
}
