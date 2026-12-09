BEGIN;

-- Detach imported media from blog records. Shared files and uploaded assets are untouched.
UPDATE "BlogArticle"
SET "coverImageKey" = NULL, "coverImageAlt" = '', "imagePosition" = 'center'
WHERE "coverImageKey" !~ '^shiva-blog/[A-Za-z0-9_-]+(/[A-Za-z0-9_-]+)*$';

UPDATE "BlogTopic"
SET "imageKey" = NULL
WHERE "imageKey" !~ '^shiva-blog/[A-Za-z0-9_-]+(/[A-Za-z0-9_-]+)*$';

COMMIT;
