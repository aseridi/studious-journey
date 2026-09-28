CREATE OR REPLACE FUNCTION match_material_embeddings(
  query_embedding vector(1536),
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
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT
    me.id,
    me.material_id,
    me.course_id,
    me.chunk_index,
    me.chunk_text,
    me.topics,
    1 - (me.embedding <=> query_embedding) as similarity
  FROM material_embeddings me
  WHERE
    (filter_course_id IS NULL OR me.course_id = filter_course_id)
    AND 1 - (me.embedding <=> query_embedding) > match_threshold
  ORDER BY me.embedding <=> query_embedding
  LIMIT match_count;
END;
$$;

CREATE OR REPLACE FUNCTION hybrid_search_materials(
  search_query text,
  query_embedding vector(1536),
  filter_course_id uuid DEFAULT NULL,
  match_count int DEFAULT 10,
  keyword_weight float DEFAULT 0.3,
  semantic_weight float DEFAULT 0.7
)
RETURNS TABLE (
  id uuid,
  material_id uuid,
  course_id uuid,
  chunk_text text,
  topics text[],
  score float
)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  WITH keyword_matches AS (
    SELECT
      me.id,
      me.material_id,
      me.course_id,
      me.chunk_text,
      me.topics,
      ts_rank(
        to_tsvector('english', me.chunk_text),
        plainto_tsquery('english', search_query)
      ) as keyword_score
    FROM material_embeddings me
    WHERE
      (filter_course_id IS NULL OR me.course_id = filter_course_id)
      AND to_tsvector('english', me.chunk_text) @@ plainto_tsquery('english', search_query)
  ),
  semantic_matches AS (
    SELECT
      me.id,
      me.material_id,
      me.course_id,
      me.chunk_text,
      me.topics,
      1 - (me.embedding <=> query_embedding) as semantic_score
    FROM material_embeddings me
    WHERE
      (filter_course_id IS NULL OR me.course_id = filter_course_id)
      AND 1 - (me.embedding <=> query_embedding) > 0.5
  )
  SELECT DISTINCT ON (combined.id)
    combined.id,
    combined.material_id,
    combined.course_id,
    combined.chunk_text,
    combined.topics,
    (
      COALESCE(km.keyword_score, 0) * keyword_weight +
      COALESCE(sm.semantic_score, 0) * semantic_weight
    ) as score
  FROM (
    SELECT id, material_id, course_id, chunk_text, topics FROM keyword_matches
    UNION
    SELECT id, material_id, course_id, chunk_text, topics FROM semantic_matches
  ) combined
  LEFT JOIN keyword_matches km ON km.id = combined.id
  LEFT JOIN semantic_matches sm ON sm.id = combined.id
  ORDER BY combined.id, score DESC
  LIMIT match_count;
END;
$$;

CREATE INDEX IF NOT EXISTS idx_material_embeddings_fts
ON material_embeddings
USING gin(to_tsvector('english', chunk_text));
