-- Recent published posts.
SELECT id, type, title, "publishedAt"
FROM "Post"
WHERE status = 'published'
ORDER BY "publishedAt" DESC
LIMIT 25 OFFSET 0;

-- Counts without multiplying comments by likes when joining two relations.
SELECT p.id, COUNT(DISTINCT c.id) AS comments,
       COUNT(DISTINCT l."userId") AS likes
FROM "Post" AS p
LEFT JOIN "Comment" AS c ON c."postId" = p.id
LEFT JOIN "Like" AS l ON l."postId" = p.id
GROUP BY p.id
ORDER BY likes DESC;

-- An array tag filter.
SELECT id, url, tags FROM "Post" WHERE 'node' = ANY(tags);
