package ru.pdval.bubooshka.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ProductDto(
        Long id,
        @NotBlank @Size(max = 255) String name) {

    public ProductDto withId(Long newId) {
        return new ProductDto(newId, name);
    }
}
