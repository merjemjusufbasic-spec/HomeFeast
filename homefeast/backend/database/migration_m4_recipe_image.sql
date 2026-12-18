-- Milestone 4: recipe photos.
-- Run this ONCE on an existing `homefeast` database (a fresh import of homefeast.sql already contains it).
USE homefeast;

ALTER TABLE recipes ADD COLUMN image_url VARCHAR(500) DEFAULT NULL COMMENT 'web link or frontend assets/ file' AFTER user_id;

UPDATE recipes SET image_url = 'assets/chicken_alfredo.jpeg'  WHERE title = 'Chicken Alfredo';
UPDATE recipes SET image_url = 'assets/brownies.jpeg'         WHERE title = 'Fudgy Brownies';
UPDATE recipes SET image_url = 'assets/spinach_lasagne.jpeg'  WHERE title = 'Spinach Lasagne';
