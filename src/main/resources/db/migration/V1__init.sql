CREATE TABLE category (
    id        BIGINT       NOT NULL,
    parent_id BIGINT,
    name      VARCHAR(255) NOT NULL,
    CONSTRAINT pk_category PRIMARY KEY (id),
    CONSTRAINT fk_category_parent FOREIGN KEY (parent_id) REFERENCES category (id)
);

CREATE INDEX idx_category_parent_id ON category (parent_id);

COMMENT ON TABLE category IS 'Expense category';
COMMENT ON COLUMN category.parent_id IS 'Parent category for hierarchical structure';
COMMENT ON COLUMN category.name IS 'Expense category name';
