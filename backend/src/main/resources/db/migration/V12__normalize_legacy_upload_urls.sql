UPDATE posts
SET image_url = REPLACE(image_url, 'http://localhost:8088/uploads/', '/uploads/')
WHERE image_url LIKE 'http://localhost:8088/uploads/%';

UPDATE posts
SET content = REPLACE(content, 'http://localhost:8088/uploads/', '/uploads/')
WHERE content LIKE '%http://localhost:8088/uploads/%';
