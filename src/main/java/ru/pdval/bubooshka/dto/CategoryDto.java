package ru.pdval.bubooshka.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CategoryDto(
        Long id,
        Long parentId,
        @NotBlank @Size(max = 255) String name) {

    public CategoryDto withId(Long newId) {
        return new CategoryDto(newId, parentId, name);
    }
}
