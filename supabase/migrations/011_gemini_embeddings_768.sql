DROP INDEX IF EXISTS idx_material_embeddings_vector;

TRUNCATE public.material_embeddings;

ALTER TABLE public.material_embeddings
  ALTER COLUMN embedding TYPE vector(768) USING NULL;

CREATE INDEX IF NOT EXISTS idx_material_embeddings_vector
  ON public.material_embeddings
  USING ivfflat (embedding vector_cosine_ops)
  WITH (lists = 100);

DROP FUNCTION IF EXISTS match_material_embeddings(vector, double precision, integer, uuid);
DROP FUNCTION IF EXISTS match_material_embeddings(vector, float, int, uuid);

CREATE OR REPLACE FUNCTION match_material_embeddings(
  query_embedding vector(768),
  match_threshold float DEFAULT 0.7,
  match_count int DEFAULT 5,
  filter_course_id uuid DEFAULT NULL
)
RETURNS TABLE (
  id uuid,
  material_id uuid,
  course_id uuid,
  chunk_index int,
  chunk_text text,
  topics text[],
  similarity float
)
LANGUAGE sql STABLE
AS $$
  SELECT
    me.id,
    me.material_id,
    me.course_id,
    me.chunk_index,
    me.chunk_text,
    me.topics,
    1 - (me.embedding <=> query_embedding) AS similarity
  FROM public.material_embeddings me
  WHERE (filter_course_id IS NULL OR me.course_id = filter_course_id)
    AND 1 - (me.embedding <=> query_embedding) > match_threshold
  ORDER BY me.embedding <=> query_embedding
  LIMIT match_count;
$$;
