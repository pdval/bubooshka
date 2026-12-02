package ru.pdval.bubooshka.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import ru.pdval.bubooshka.entity.Category;

public interface CategoryRepository extends JpaRepository<Category, Long> {

    /**
     * Ids of the category itself and of all its descendants. Empty if the category does not exist.
     * UNION (not UNION ALL) guarantees termination even if the data contains a cycle.
     */
    @Query(value = """
            WITH RECURSIVE tree(id) AS (
                SELECT c.id FROM category c WHERE c.id = :id
                UNION
                SELECT ch.id FROM category ch JOIN tree t ON ch.parent_id = t.id
            )
            SELECT id FROM tree
            """, nativeQuery = true)
    List<Long> findSubtreeIds(@Param("id") Long id);
}
