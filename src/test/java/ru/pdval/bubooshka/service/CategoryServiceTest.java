package ru.pdval.bubooshka.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;

import ru.pdval.bubooshka.dto.CategoryDto;
import ru.pdval.bubooshka.entity.Category;
import ru.pdval.bubooshka.exception.NotFoundException;
import ru.pdval.bubooshka.mapper.CategoryMapper;
import ru.pdval.bubooshka.repository.CategoryRepository;

@ExtendWith(MockitoExtension.class)
class CategoryServiceTest {

    @Mock
    private CategoryRepository repository;

    @Mock
    private CategoryMapper mapper;

    @InjectMocks
    private CategoryService service;

    @Test
    void findAllMapsPageToDto() {
        Pageable pageable = PageRequest.of(0, 10);
        Category entity = new Category();
        CategoryDto dto = new CategoryDto(1L, null, "Food");
        when(repository.findAll(pageable)).thenReturn(new PageImpl<>(List.of(entity), pageable, 1));
        when(mapper.toDto(entity)).thenReturn(dto);

        Page<CategoryDto> result = service.findAll(pageable);

        assertThat(result.getContent()).containsExactly(dto);
    }

    @Test
    void saveCreatesEntityWhenIdIsNull() {
        CategoryDto dto = new CategoryDto(null, null, "Food");
        CategoryDto saved = new CategoryDto(1L, null, "Food");
        Category entity = new Category();
        when(mapper.toEntity(dto)).thenReturn(entity);
        when(repository.save(entity)).thenReturn(entity);
        when(mapper.toDto(entity)).thenReturn(saved);

        CategoryDto result = service.save(dto);

        assertThat(result).isEqualTo(saved);
        verify(mapper, never()).update(any(), any());
    }

    @Test
    void saveUpdatesEntityWhenIdIsPresent() {
        CategoryDto dto = new CategoryDto(1L, null, "Food");
        Category entity = new Category();
        when(repository.findById(1L)).thenReturn(Optional.of(entity));
        when(repository.save(entity)).thenReturn(entity);
        when(mapper.toDto(entity)).thenReturn(dto);

        CategoryDto result = service.save(dto);

        assertThat(result).isEqualTo(dto);
        verify(mapper).update(dto, entity);
        verify(mapper, never()).toEntity(any());
    }

    @Test
    void saveThrowsWhenEntityToUpdateNotFound() {
        CategoryDto dto = new CategoryDto(5L, null, "Food");
        when(repository.findById(5L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.save(dto)).isInstanceOf(NotFoundException.class);
    }

    @Test
    void deleteRemovesExistingEntity() {
        when(repository.existsById(1L)).thenReturn(true);

        service.delete(1L);

        verify(repository).deleteById(1L);
    }

    @Test
    void deleteThrowsWhenEntityNotFound() {
        when(repository.existsById(5L)).thenReturn(false);

        assertThatThrownBy(() -> service.delete(5L)).isInstanceOf(NotFoundException.class);
        verify(repository, never()).deleteById(any());
    }
}
