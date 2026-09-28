#!/usr/bin/env python3
import subprocess, collections, pathlib, os, sys

SOCK = os.environ.get("PGSOCK", "/tmp/pgsock")
DB = os.environ.get("PGDATABASE", "sb")
PSQL = ["psql", "-h", SOCK, "-U", "postgres", "-d", DB, "-tAF", "|", "-c"]

def q(sql):
    r = subprocess.run(PSQL + [sql], capture_output=True, text=True)
    if r.returncode != 0:
        sys.exit(f"psql failed: {r.stderr.strip()}")
    return [l.split("|") for l in r.stdout.strip().splitlines() if l]

def ts_type(data_type, udt):
    if udt == "_text":
        return "string[]"
    if udt == "_float4":
        return "number[]"
    if data_type == "ARRAY":
        return "string[]"
    if udt in ("jsonb", "json"):
        return "Json"
    if udt in ("int2", "int4", "int8", "numeric", "float4", "float8"):
        return "number"
    if udt == "bool":
        return "boolean"
    return "string"

cols = q("""
select c.table_name, c.column_name, c.data_type, c.udt_name, c.is_nullable,
       (c.column_default is not null or c.is_identity='YES')
from information_schema.columns c
join information_schema.tables t
  on t.table_name=c.table_name and t.table_schema=c.table_schema
where c.table_schema='public' and t.table_type='BASE TABLE'
order by c.table_name, c.ordinal_position
""")

fks = q("""
select tc.table_name, kcu.column_name, ccu.table_name, ccu.column_name, tc.constraint_name
from information_schema.table_constraints tc
join information_schema.key_column_usage kcu on tc.constraint_name=kcu.constraint_name
join information_schema.constraint_column_usage ccu on tc.constraint_name=ccu.constraint_name
where tc.constraint_type='FOREIGN KEY' and tc.table_schema='public'
order by 1,2
""")

rels = collections.defaultdict(list)
for tbl, col, ftbl, fcol, cname in fks:
    rels[tbl].append((cname, col, ftbl, fcol))

tables = collections.OrderedDict()
for t, col, dt, udt, nullable, hasdef in cols:
    tables.setdefault(t, []).append({
        "name": col, "ts": ts_type(dt, udt),
        "null": nullable == "YES", "default": hasdef == "t",
    })

MANAGED = {"id", "created_at"}

o = ['''export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {''']

for t, cs in tables.items():
    o.append(f"      {t}: {{")
    o.append("        Row: {")
    for c in cs:
        o.append(f"          {c['name']}: {c['ts']}{' | null' if c['null'] else ''}")
    o.append("        }")
    o.append("        Insert: {")
    for c in cs:
        opt = "?" if (c["default"] or c["null"]) else ""
        o.append(f"          {c['name']}{opt}: {c['ts']}{' | null' if c['null'] else ''}")
    o.append("        }")
    o.append("        Update: {")
    for c in cs:
        if c["name"] in MANAGED:
            continue
        o.append(f"          {c['name']}?: {c['ts']}{' | null' if c['null'] else ''}")
    o.append("        }")

    o.append("        Relationships: [")
    for cname, col, ftbl, fcol in rels.get(t, []):
        o.append("          {")
        o.append(f'            foreignKeyName: "{cname}"')
        o.append(f'            columns: ["{col}"]')
        o.append("            isOneToOne: false")
        o.append(f'            referencedRelation: "{ftbl}"')
        o.append(f'            referencedColumns: ["{fcol}"]')
        o.append("          },")
    o.append("        ]")
    o.append("      }")

o += [
    "    }",
    "    Views: Record<string, never>",
    "    Functions: {",
    "      match_material_embeddings: {",
    "        Args: {",
    "          query_embedding: number[]",
    "          match_threshold?: number",
    "          match_count?: number",
    "          filter_course_id?: string",
    "        }",
    "        Returns: {",
    "          id: string",
    "          material_id: string",
    "          course_id: string",
    "          chunk_index: number",
    "          chunk_text: string",
    "          topics: string[]",
    "          similarity: number",
    "        }[]",
    "      }",
    "    }",
    "    Enums: Record<string, never>",
    "    CompositeTypes: Record<string, never>",
    "  }",
    "}",
    "",
]

ALIASES = [
    ("Profile", "profiles"), ("Course", "courses"), ("StudentContext", "student_context"),
    ("Material", "materials"), ("Assignment", "assignments"),
    ("WorkSubmission", "work_submissions"), ("CalendarEvent", "calendar_events"),
    ("Notification", "notifications"), ("ChatSession", "chat_sessions"),
    ("ChatMessage", "chat_messages"), ("MaterialEmbedding", "material_embeddings"),
    ("MaterialAnalysis", "material_analysis"), ("AIInteractionLog", "ai_interaction_logs"),
    ("Feedback", "feedback"),
]

for label, suffix in (("// Convenience row aliases", "Row"),
                      ("// Insert aliases", "Insert"),
                      ("// Update aliases", "Update")):
    o.append(label)
    for alias, table in ALIASES:
        if table in tables:
            name = alias if suffix == "Row" else alias + suffix
            o.append(f"export type {name} = Database['public']['Tables']['{table}']['{suffix}']")
    o.append("")

pathlib.Path("src/types/database.ts").write_text("\n".join(o))
print(f"wrote src/types/database.ts — {len(tables)} tables, {len(fks)} relationships")
