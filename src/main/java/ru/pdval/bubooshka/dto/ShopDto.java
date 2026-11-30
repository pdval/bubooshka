package ru.pdval.bubooshka.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ShopDto(
        Long id,
        @NotBlank @Size(max = 255) String name) {

    public ShopDto withId(Long newId) {
        return new ShopDto(newId, name);
    }
}
