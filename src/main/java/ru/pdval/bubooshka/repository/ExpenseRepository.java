package ru.pdval.bubooshka.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import ru.pdval.bubooshka.entity.Expense;

public interface ExpenseRepository extends JpaRepository<Expense, Long> {
}
