package ru.pdval.bubooshka.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import ru.pdval.bubooshka.entity.Shop;

public interface ShopRepository extends JpaRepository<Shop, Long> {
}
