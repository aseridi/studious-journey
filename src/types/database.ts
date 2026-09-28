export type Json = string | number | boolean | null | {
    [key: string]: Json | undefined;
} | Json[];
export interface Database {
    public: {
        Tables: {
            ai_interaction_logs: {
                Row: {
                    id: string;
                    interaction_type: string;
                    model: string;
                    messages: Json | null;
                    prompt_text: string | null;
                    temperature: number | null;
                    max_tokens: number | null;
                    response_content: string | null;
                    response_metadata: Json | null;
                    duration_ms: number | null;
                    error: string | null;
                    context_metadata: Json | null;
                    created_at: string;
                    user_id: string | null;
                };
                Insert: {
                    id?: string;
                    interaction_type: string;
                    model: string;
                    messages?: Json | null;
                    prompt_text?: string | null;
                    temperature?: number | null;
                    max_tokens?: number | null;
                    response_content?: string | null;
                    response_metadata?: Json | null;
                    duration_ms?: number | null;
                    error?: string | null;
                    context_metadata?: Json | null;
                    created_at?: string;
                    user_id?: string | null;
                };
                Update: {
                    interaction_type?: string;
                    model?: string;
                    messages?: Json | null;
                    prompt_text?: string | null;
                    temperature?: number | null;
                    max_tokens?: number | null;
                    response_content?: string | null;
                    response_metadata?: Json | null;
                    duration_ms?: number | null;
                    error?: string | null;
                    context_metadata?: Json | null;
                    user_id?: string | null;
                };
                Relationships: [
                    {
                        foreignKeyName: "ai_interaction_logs_user_id_fkey";
                        columns: [
                            "user_id"
                        ];
                        isOneToOne: false;
                        referencedRelation: "profiles";
                        referencedColumns: [
                            "id"
                        ];
                    }
                ];
            };
            assignments: {
                Row: {
                    id: string;
                    course_id: string;
                    user_id: string;
                    material_id: string | null;
                    title: string;
                    description: string | null;
                    instructions: string | null;
                    due_date: string;
                    start_date: string | null;
                    status: string | null;
                    work_submitted: boolean | null;
                    work_validated: boolean | null;
                    last_submission_at: string | null;
                    priority: string | null;
                    estimated_hours: number | null;
                    actual_hours: number | null;
                    topics: string[] | null;
                    requirements: string[] | null;
                    notification_active: boolean | null;
                    notification_silenced_until: string | null;
                    last_notification_sent: string | null;
                    notification_count: number | null;
                    grade: string | null;
                    feedback: string | null;
                    created_at: string | null;
                    updated_at: string | null;
                    estimated_minutes: number | null;
                    notes: string | null;
                    tags: string[] | null;
                    completed_at: string | null;
                };
                Insert: {
                    id?: string;
                    course_id: string;
                    user_id: string;
                    material_id?: string | null;
                    title: string;
                    description?: string | null;
                    instructions?: string | null;
                    due_date: string;
                    start_date?: string | null;
                    status?: string | null;
                    work_submitted?: boolean | null;
                    work_validated?: boolean | null;
                    last_submission_at?: string | null;
                    priority?: string | null;
                    estimated_hours?: number | null;
                    actual_hours?: number | null;
                    topics?: string[] | null;
                    requirements?: string[] | null;
                    notification_active?: boolean | null;
                    notification_silenced_until?: string | null;
                    last_notification_sent?: string | null;
                    notification_count?: number | null;
                    grade?: string | null;
                    feedback?: string | null;
                    created_at?: string | null;
                    updated_at?: string | null;
                    estimated_minutes?: number | null;
                    notes?: string | null;
                    tags?: string[] | null;
                    completed_at?: string | null;
                };
                Update: {
                    course_id?: string;
                    user_id?: string;
                    material_id?: string | null;
                    title?: string;
                    description?: string | null;
                    instructions?: string | null;
                    due_date?: string;
                    start_date?: string | null;
                    status?: string | null;
                    work_submitted?: boolean | null;
                    work_validated?: boolean | null;
                    last_submission_at?: string | null;
                    priority?: string | null;
                    estimated_hours?: number | null;
                    actual_hours?: number | null;
                    topics?: string[] | null;
                    requirements?: string[] | null;
                    notification_active?: boolean | null;
                    notification_silenced_until?: string | null;
                    last_notification_sent?: string | null;
                    notification_count?: number | null;
                    grade?: string | null;
                    feedback?: string | null;
                    updated_at?: string | null;
                    estimated_minutes?: number | null;
                    notes?: string | null;
                    tags?: string[] | null;
                    completed_at?: string | null;
                };
                Relationships: [
                    {
                        foreignKeyName: "assignments_course_id_fkey";
                        columns: [
                            "course_id"
                        ];
                        isOneToOne: false;
                        referencedRelation: "courses";
                        referencedColumns: [
                            "id"
                        ];
                    },
                    {
                        foreignKeyName: "assignments_material_id_fkey";
                        columns: [
                            "material_id"
                        ];
                        isOneToOne: false;
                        referencedRelation: "materials";
                        referencedColumns: [
                            "id"
                        ];
                    },
                    {
                        foreignKeyName: "assignments_user_id_fkey";
                        columns: [
                            "user_id"
                        ];
                        isOneToOne: false;
                        referencedRelation: "profiles";
                        referencedColumns: [
                            "id"
                        ];
                    }
                ];
            };
            calendar_events: {
                Row: {
                    id: string;
                    user_id: string;
                    course_id: string | null;
                    assignment_id: string | null;
                    title: string;
                    description: string | null;
                    event_type: string;
                    start_time: string;
                    end_time: string | null;
                    is_recurring: boolean | null;
                    color: string | null;
                    created_at: string | null;
                    updated_at: string | null;
                    is_all_day: boolean | null;
                    location: string | null;
                    recurrence: Json | null;
                    reminder_minutes: number | null;
                };
                Insert: {
                    id?: string;
                    user_id: string;
                    course_id?: string | null;
                    assignment_id?: string | null;
                    title: string;
                    description?: string | null;
                    event_type: string;
                    start_time: string;
                    end_time?: string | null;
                    is_recurring?: boolean | null;
                    color?: string | null;
                    created_at?: string | null;
                    updated_at?: string | null;
                    is_all_day?: boolean | null;
                    location?: string | null;
                    recurrence?: Json | null;
                    reminder_minutes?: number | null;
                };
                Update: {
                    user_id?: string;
                    course_id?: string | null;
                    assignment_id?: string | null;
                    title?: string;
                    description?: string | null;
                    event_type?: string;
                    start_time?: string;
                    end_time?: string | null;
                    is_recurring?: boolean | null;
                    color?: string | null;
                    updated_at?: string | null;
                    is_all_day?: boolean | null;
                    location?: string | null;
                    recurrence?: Json | null;
                    reminder_minutes?: number | null;
                };
                Relationships: [
                    {
                        foreignKeyName: "calendar_events_assignment_id_fkey";
                        columns: [
                            "assignment_id"
                        ];
                        isOneToOne: false;
                        referencedRelation: "assignments";
                        referencedColumns: [
                            "id"
                        ];
                    },
                    {
                        foreignKeyName: "calendar_events_course_id_fkey";
                        columns: [
                            "course_id"
                        ];
                        isOneToOne: false;
                        referencedRelation: "courses";
                        referencedColumns: [
                            "id"
                        ];
                    },
                    {
                        foreignKeyName: "calendar_events_user_id_fkey";
                        columns: [
                            "user_id"
                        ];
                        isOneToOne: false;
                        referencedRelation: "profiles";
                        referencedColumns: [
                            "id"
                        ];
                    }
                ];
            };
            chat_messages: {
                Row: {
                    id: string;
                    session_id: string;
                    user_id: string;
                    role: string;
                    content: string;
                    injected_context: Json | null;
                    referenced_materials: string[] | null;
                    helpful_rating: number | null;
                    created_at: string | null;
                };
                Insert: {
                    id?: string;
                    session_id: string;
                    user_id: string;
                    role: string;
                    content: string;
                    injected_context?: Json | null;
                    referenced_materials?: string[] | null;
                    helpful_rating?: number | null;
                    created_at?: string | null;
                };
                Update: {
                    session_id?: string;
                    user_id?: string;
                    role?: string;
                    content?: string;
                    injected_context?: Json | null;
                    referenced_materials?: string[] | null;
                    helpful_rating?: number | null;
                };
                Relationships: [
                    {
                        foreignKeyName: "chat_messages_session_id_fkey";
                        columns: [
                            "session_id"
                        ];
                        isOneToOne: false;
                        referencedRelation: "chat_sessions";
                        referencedColumns: [
                            "id"
                        ];
                    },
                    {
                        foreignKeyName: "chat_messages_user_id_fkey";
                        columns: [
                            "user_id"
                        ];
                        isOneToOne: false;
                        referencedRelation: "profiles";
                        referencedColumns: [
                            "id"
                        ];
                    }
                ];
            };
            chat_sessions: {
                Row: {
                    id: string;
                    user_id: string;
                    course_id: string | null;
                    title: string | null;
                    summary: string | null;
                    topics_discussed: string[] | null;
                    created_at: string | null;
                    updated_at: string | null;
                };
                Insert: {
                    id?: string;
                    user_id: string;
                    course_id?: string | null;
                    title?: string | null;
                    summary?: string | null;
                    topics_discussed?: string[] | null;
                    created_at?: string | null;
                    updated_at?: string | null;
                };
                Update: {
                    user_id?: string;
                    course_id?: string | null;
                    title?: string | null;
                    summary?: string | null;
                    topics_discussed?: string[] | null;
                    updated_at?: string | null;
                };
                Relationships: [
                    {
                        foreignKeyName: "chat_sessions_course_id_fkey";
                        columns: [
                            "course_id"
                        ];
                        isOneToOne: false;
                        referencedRelation: "courses";
                        referencedColumns: [
                            "id"
                        ];
                    },
                    {
                        foreignKeyName: "chat_sessions_user_id_fkey";
                        columns: [
                            "user_id"
                        ];
                        isOneToOne: false;
                        referencedRelation: "profiles";
                        referencedColumns: [
                            "id"
                        ];
                    }
                ];
            };
            courses: {
                Row: {
                    id: string;
                    user_id: string;
                    name: string;
                    code: string | null;
                    professor: string | null;
                    description: string | null;
                    start_date: string | null;
                    end_date: string | null;
                    schedule: Json | null;
                    color: string | null;
                    is_active: boolean | null;
                    created_at: string | null;
                    updated_at: string | null;
                };
                Insert: {
                    id?: string;
                    user_id: string;
                    name: string;
                    code?: string | null;
                    professor?: string | null;
                    description?: string | null;
                    start_date?: string | null;
                    end_date?: string | null;
                    schedule?: Json | null;
                    color?: string | null;
                    is_active?: boolean | null;
                    created_at?: string | null;
                    updated_at?: string | null;
                };
                Update: {
                    user_id?: string;
                    name?: string;
                    code?: string | null;
                    professor?: string | null;
                    description?: string | null;
                    start_date?: string | null;
                    end_date?: string | null;
                    schedule?: Json | null;
                    color?: string | null;
                    is_active?: boolean | null;
                    updated_at?: string | null;
                };
                Relationships: [
                    {
                        foreignKeyName: "courses_user_id_fkey";
                        columns: [
                            "user_id"
                        ];
                        isOneToOne: false;
                        referencedRelation: "profiles";
                        referencedColumns: [
                            "id"
                        ];
                    }
                ];
            };
            feedback: {
                Row: {
                    id: string;
                    user_id: string;
                    page_url: string;
                    category: string;
                    message: string;
                    screenshot_url: string | null;
                    created_at: string | null;
                    read_at: string | null;
                    resolved_at: string | null;
                    admin_notes: string | null;
                };
                Insert: {
                    id?: string;
                    user_id: string;
                    page_url: string;
                    category?: string;
                    message: string;
                    screenshot_url?: string | null;
                    created_at?: string | null;
                    read_at?: string | null;
                    resolved_at?: string | null;
                    admin_notes?: string | null;
                };
                Update: {
                    user_id?: string;
                    page_url?: string;
                    category?: string;
                    message?: string;
                    screenshot_url?: string | null;
                    read_at?: string | null;
                    resolved_at?: string | null;
                    admin_notes?: string | null;
                };
                Relationships: [
                    {
                        foreignKeyName: "feedback_user_id_fkey";
                        columns: [
                            "user_id"
                        ];
                        isOneToOne: false;
                        referencedRelation: "profiles";
                        referencedColumns: [
                            "id"
                        ];
                    }
                ];
            };
            material_analysis: {
                Row: {
                    id: string;
                    material_id: string;
                    user_id: string;
                    key_concepts: Json | null;
                    flashcards: Json | null;
                    practice_questions: Json | null;
                    summary: string | null;
                    structured_content: string | null;
                    analysis_version: string | null;
                    created_at: string | null;
                    updated_at: string | null;
                };
                Insert: {
                    id?: string;
                    material_id: string;
                    user_id: string;
                    key_concepts?: Json | null;
                    flashcards?: Json | null;
                    practice_questions?: Json | null;
                    summary?: string | null;
                    structured_content?: string | null;
                    analysis_version?: string | null;
                    created_at?: string | null;
                    updated_at?: string | null;
                };
                Update: {
                    material_id?: string;
                    user_id?: string;
                    key_concepts?: Json | null;
                    flashcards?: Json | null;
                    practice_questions?: Json | null;
                    summary?: string | null;
                    structured_content?: string | null;
                    analysis_version?: string | null;
                    updated_at?: string | null;
                };
                Relationships: [
                    {
                        foreignKeyName: "material_analysis_material_id_fkey";
                        columns: [
                            "material_id"
                        ];
                        isOneToOne: false;
                        referencedRelation: "materials";
                        referencedColumns: [
                            "id"
                        ];
                    },
                    {
                        foreignKeyName: "material_analysis_user_id_fkey";
                        columns: [
                            "user_id"
                        ];
                        isOneToOne: false;
                        referencedRelation: "users";
                        referencedColumns: [
                            "id"
                        ];
                    }
                ];
            };
            material_embeddings: {
                Row: {
                    id: string;
                    material_id: string;
                    course_id: string;
                    chunk_index: number;
                    chunk_text: string;
                    embedding: number[] | null;
                    topics: string[] | null;
                    created_at: string | null;
                };
                Insert: {
                    id?: string;
                    material_id: string;
                    course_id: string;
                    chunk_index: number;
                    chunk_text: string;
                    embedding?: number[] | null;
                    topics?: string[] | null;
                    created_at?: string | null;
                };
                Update: {
                    material_id?: string;
                    course_id?: string;
                    chunk_index?: number;
                    chunk_text?: string;
                    embedding?: number[] | null;
                    topics?: string[] | null;
                };
                Relationships: [
                    {
                        foreignKeyName: "material_embeddings_course_id_fkey";
                        columns: [
                            "course_id"
                        ];
                        isOneToOne: false;
                        referencedRelation: "courses";
                        referencedColumns: [
                            "id"
                        ];
                    },
                    {
                        foreignKeyName: "material_embeddings_material_id_fkey";
                        columns: [
                            "material_id"
                        ];
                        isOneToOne: false;
                        referencedRelation: "materials";
                        referencedColumns: [
                            "id"
                        ];
                    }
                ];
            };
            materials: {
                Row: {
                    id: string;
                    course_id: string;
                    user_id: string;
                    title: string;
                    description: string | null;
                    material_type: string;
                    original_filename: string | null;
                    file_size: number | null;
                    raw_text: string | null;
                    extracted_topics: string[] | null;
                    extracted_dates: Json | null;
                    extracted_action_items: Json | null;
                    extracted_requirements: string[] | null;
                    is_processed: boolean | null;
                    processing_error: string | null;
                    source_text: string | null;
                    created_at: string | null;
                    updated_at: string | null;
                    has_analysis: boolean | null;
                    source_url: string | null;
                    file_path: string | null;
                    mime_type: string | null;
                };
                Insert: {
                    id?: string;
                    course_id: string;
                    user_id: string;
                    title: string;
                    description?: string | null;
                    material_type: string;
                    original_filename?: string | null;
                    file_size?: number | null;
                    raw_text?: string | null;
                    extracted_topics?: string[] | null;
                    extracted_dates?: Json | null;
                    extracted_action_items?: Json | null;
                    extracted_requirements?: string[] | null;
                    is_processed?: boolean | null;
                    processing_error?: string | null;
                    source_text?: string | null;
                    created_at?: string | null;
                    updated_at?: string | null;
                    has_analysis?: boolean | null;
                    source_url?: string | null;
                    file_path?: string | null;
                    mime_type?: string | null;
                };
                Update: {
                    course_id?: string;
                    user_id?: string;
                    title?: string;
                    description?: string | null;
                    material_type?: string;
                    original_filename?: string | null;
                    file_size?: number | null;
                    raw_text?: string | null;
                    extracted_topics?: string[] | null;
                    extracted_dates?: Json | null;
                    extracted_action_items?: Json | null;
                    extracted_requirements?: string[] | null;
                    is_processed?: boolean | null;
                    processing_error?: string | null;
                    source_text?: string | null;
                    updated_at?: string | null;
                    has_analysis?: boolean | null;
                    source_url?: string | null;
                    file_path?: string | null;
                    mime_type?: string | null;
                };
                Relationships: [
                    {
                        foreignKeyName: "materials_course_id_fkey";
                        columns: [
                            "course_id"
                        ];
                        isOneToOne: false;
                        referencedRelation: "courses";
                        referencedColumns: [
                            "id"
                        ];
                    },
                    {
                        foreignKeyName: "materials_user_id_fkey";
                        columns: [
                            "user_id"
                        ];
                        isOneToOne: false;
                        referencedRelation: "profiles";
                        referencedColumns: [
                            "id"
                        ];
                    }
                ];
            };
            notifications: {
                Row: {
                    id: string;
                    user_id: string;
                    assignment_id: string | null;
                    title: string;
                    message: string;
                    notification_type: string;
                    channel: string;
                    scheduled_for: string;
                    sent_at: string | null;
                    is_sent: boolean | null;
                    is_read: boolean | null;
                    is_dismissed: boolean | null;
                    escalation_level: number | null;
                    days_until_due: number | null;
                    created_at: string | null;
                    read_at: string | null;
                    link: string | null;
                    send_attempts: number;
                    last_error: string | null;
                    last_attempt_at: string | null;
                };
                Insert: {
                    id?: string;
                    user_id: string;
                    assignment_id?: string | null;
                    title: string;
                    message: string;
                    notification_type: string;
                    channel: string;
                    scheduled_for: string;
                    sent_at?: string | null;
                    is_sent?: boolean | null;
                    is_read?: boolean | null;
                    is_dismissed?: boolean | null;
                    escalation_level?: number | null;
                    days_until_due?: number | null;
                    created_at?: string | null;
                    read_at?: string | null;
                    link?: string | null;
                    send_attempts?: number;
                    last_error?: string | null;
                    last_attempt_at?: string | null;
                };
                Update: {
                    user_id?: string;
                    assignment_id?: string | null;
                    title?: string;
                    message?: string;
                    notification_type?: string;
                    channel?: string;
                    scheduled_for?: string;
                    sent_at?: string | null;
                    is_sent?: boolean | null;
                    is_read?: boolean | null;
                    is_dismissed?: boolean | null;
                    escalation_level?: number | null;
                    days_until_due?: number | null;
                    read_at?: string | null;
                    link?: string | null;
                    send_attempts?: number;
                    last_error?: string | null;
                    last_attempt_at?: string | null;
                };
                Relationships: [
                    {
                        foreignKeyName: "notifications_assignment_id_fkey";
                        columns: [
                            "assignment_id"
                        ];
                        isOneToOne: false;
                        referencedRelation: "assignments";
                        referencedColumns: [
                            "id"
                        ];
                    },
                    {
                        foreignKeyName: "notifications_user_id_fkey";
                        columns: [
                            "user_id"
                        ];
                        isOneToOne: false;
                        referencedRelation: "profiles";
                        referencedColumns: [
                            "id"
                        ];
                    }
                ];
            };
            profiles: {
                Row: {
                    id: string;
                    email: string;
                    full_name: string | null;
                    semester_start_date: string | null;
                    current_semester: string | null;
                    timezone: string | null;
                    notification_email: string | null;
                    notification_preferences: Json | null;
                    created_at: string | null;
                    updated_at: string | null;
                };
                Insert: {
                    id: string;
                    email: string;
                    full_name?: string | null;
                    semester_start_date?: string | null;
                    current_semester?: string | null;
                    timezone?: string | null;
                    notification_email?: string | null;
                    notification_preferences?: Json | null;
                    created_at?: string | null;
                    updated_at?: string | null;
                };
                Update: {
                    email?: string;
                    full_name?: string | null;
                    semester_start_date?: string | null;
                    current_semester?: string | null;
                    timezone?: string | null;
                    notification_email?: string | null;
                    notification_preferences?: Json | null;
                    updated_at?: string | null;
                };
                Relationships: [
                    {
                        foreignKeyName: "profiles_id_fkey";
                        columns: [
                            "id"
                        ];
                        isOneToOne: false;
                        referencedRelation: "users";
                        referencedColumns: [
                            "id"
                        ];
                    }
                ];
            };
            student_context: {
                Row: {
                    id: string;
                    user_id: string;
                    course_id: string | null;
                    current_week: number | null;
                    struggle_areas: string[] | null;
                    strength_areas: string[] | null;
                    learning_style: string | null;
                    preferred_explanation_depth: string | null;
                    recent_topics_studied: string[] | null;
                    last_study_session: string | null;
                    total_study_hours: number | null;
                    instructor_notes: string | null;
                    personal_goals: string[] | null;
                    context_summary: string | null;
                    created_at: string | null;
                    updated_at: string | null;
                };
                Insert: {
                    id?: string;
                    user_id: string;
                    course_id?: string | null;
                    current_week?: number | null;
                    struggle_areas?: string[] | null;
                    strength_areas?: string[] | null;
                    learning_style?: string | null;
                    preferred_explanation_depth?: string | null;
                    recent_topics_studied?: string[] | null;
                    last_study_session?: string | null;
                    total_study_hours?: number | null;
                    instructor_notes?: string | null;
                    personal_goals?: string[] | null;
                    context_summary?: string | null;
                    created_at?: string | null;
                    updated_at?: string | null;
                };
                Update: {
                    user_id?: string;
                    course_id?: string | null;
                    current_week?: number | null;
                    struggle_areas?: string[] | null;
                    strength_areas?: string[] | null;
                    learning_style?: string | null;
                    preferred_explanation_depth?: string | null;
                    recent_topics_studied?: string[] | null;
                    last_study_session?: string | null;
                    total_study_hours?: number | null;
                    instructor_notes?: string | null;
                    personal_goals?: string[] | null;
                    context_summary?: string | null;
                    updated_at?: string | null;
                };
                Relationships: [
                    {
                        foreignKeyName: "student_context_course_id_fkey";
                        columns: [
                            "course_id"
                        ];
                        isOneToOne: false;
                        referencedRelation: "courses";
                        referencedColumns: [
                            "id"
                        ];
                    },
                    {
                        foreignKeyName: "student_context_user_id_fkey";
                        columns: [
                            "user_id"
                        ];
                        isOneToOne: false;
                        referencedRelation: "profiles";
                        referencedColumns: [
                            "id"
                        ];
                    }
                ];
            };
            work_submissions: {
                Row: {
                    id: string;
                    assignment_id: string;
                    user_id: string;
                    submission_type: string;
                    content: string | null;
                    file_name: string | null;
                    validation_score: number | null;
                    validation_feedback: string | null;
                    validation_timestamp: string | null;
                    silenced_notifications: boolean | null;
                    word_count: number | null;
                    line_count: number | null;
                    created_at: string | null;
                    file_path: string | null;
                    submitted_at: string | null;
                    is_valid: boolean | null;
                };
                Insert: {
                    id?: string;
                    assignment_id: string;
                    user_id: string;
                    submission_type: string;
                    content?: string | null;
                    file_name?: string | null;
                    validation_score?: number | null;
                    validation_feedback?: string | null;
                    validation_timestamp?: string | null;
                    silenced_notifications?: boolean | null;
                    word_count?: number | null;
                    line_count?: number | null;
                    created_at?: string | null;
                    file_path?: string | null;
                    submitted_at?: string | null;
                    is_valid?: boolean | null;
                };
                Update: {
                    assignment_id?: string;
                    user_id?: string;
                    submission_type?: string;
                    content?: string | null;
                    file_name?: string | null;
                    validation_score?: number | null;
                    validation_feedback?: string | null;
                    validation_timestamp?: string | null;
                    silenced_notifications?: boolean | null;
                    word_count?: number | null;
                    line_count?: number | null;
                    file_path?: string | null;
                    submitted_at?: string | null;
                    is_valid?: boolean | null;
                };
                Relationships: [
                    {
                        foreignKeyName: "work_submissions_assignment_id_fkey";
                        columns: [
                            "assignment_id"
                        ];
                        isOneToOne: false;
                        referencedRelation: "assignments";
                        referencedColumns: [
                            "id"
                        ];
                    },
                    {
                        foreignKeyName: "work_submissions_user_id_fkey";
                        columns: [
                            "user_id"
                        ];
                        isOneToOne: false;
                        referencedRelation: "profiles";
                        referencedColumns: [
                            "id"
                        ];
                    }
                ];
            };
        };
        Views: Record<string, never>;
        Functions: {
            match_material_embeddings: {
                Args: {
                    query_embedding: number[];
                    match_threshold?: number;
                    match_count?: number;
                    filter_course_id?: string;
                };
                Returns: {
                    id: string;
                    material_id: string;
                    course_id: string;
                    chunk_index: number;
                    chunk_text: string;
                    topics: string[];
                    similarity: number;
                }[];
            };
        };
        Enums: Record<string, never>;
        CompositeTypes: Record<string, never>;
    };
}
export type Profile = Database['public']['Tables']['profiles']['Row'];
export type Course = Database['public']['Tables']['courses']['Row'];
export type StudentContext = Database['public']['Tables']['student_context']['Row'];
export type Material = Database['public']['Tables']['materials']['Row'];
export type Assignment = Database['public']['Tables']['assignments']['Row'];
export type WorkSubmission = Database['public']['Tables']['work_submissions']['Row'];
export type CalendarEvent = Database['public']['Tables']['calendar_events']['Row'];
export type Notification = Database['public']['Tables']['notifications']['Row'];
export type ChatSession = Database['public']['Tables']['chat_sessions']['Row'];
export type ChatMessage = Database['public']['Tables']['chat_messages']['Row'];
export type MaterialEmbedding = Database['public']['Tables']['material_embeddings']['Row'];
export type MaterialAnalysis = Database['public']['Tables']['material_analysis']['Row'];
export type AIInteractionLog = Database['public']['Tables']['ai_interaction_logs']['Row'];
export type Feedback = Database['public']['Tables']['feedback']['Row'];
export type ProfileInsert = Database['public']['Tables']['profiles']['Insert'];
export type CourseInsert = Database['public']['Tables']['courses']['Insert'];
export type StudentContextInsert = Database['public']['Tables']['student_context']['Insert'];
export type MaterialInsert = Database['public']['Tables']['materials']['Insert'];
export type AssignmentInsert = Database['public']['Tables']['assignments']['Insert'];
export type WorkSubmissionInsert = Database['public']['Tables']['work_submissions']['Insert'];
export type CalendarEventInsert = Database['public']['Tables']['calendar_events']['Insert'];
export type NotificationInsert = Database['public']['Tables']['notifications']['Insert'];
export type ChatSessionInsert = Database['public']['Tables']['chat_sessions']['Insert'];
export type ChatMessageInsert = Database['public']['Tables']['chat_messages']['Insert'];
export type MaterialEmbeddingInsert = Database['public']['Tables']['material_embeddings']['Insert'];
export type MaterialAnalysisInsert = Database['public']['Tables']['material_analysis']['Insert'];
export type AIInteractionLogInsert = Database['public']['Tables']['ai_interaction_logs']['Insert'];
export type FeedbackInsert = Database['public']['Tables']['feedback']['Insert'];
export type ProfileUpdate = Database['public']['Tables']['profiles']['Update'];
export type CourseUpdate = Database['public']['Tables']['courses']['Update'];
export type StudentContextUpdate = Database['public']['Tables']['student_context']['Update'];
export type MaterialUpdate = Database['public']['Tables']['materials']['Update'];
export type AssignmentUpdate = Database['public']['Tables']['assignments']['Update'];
export type WorkSubmissionUpdate = Database['public']['Tables']['work_submissions']['Update'];
export type CalendarEventUpdate = Database['public']['Tables']['calendar_events']['Update'];
export type NotificationUpdate = Database['public']['Tables']['notifications']['Update'];
export type ChatSessionUpdate = Database['public']['Tables']['chat_sessions']['Update'];
export type ChatMessageUpdate = Database['public']['Tables']['chat_messages']['Update'];
export type MaterialEmbeddingUpdate = Database['public']['Tables']['material_embeddings']['Update'];
export type MaterialAnalysisUpdate = Database['public']['Tables']['material_analysis']['Update'];
export type AIInteractionLogUpdate = Database['public']['Tables']['ai_interaction_logs']['Update'];
export type FeedbackUpdate = Database['public']['Tables']['feedback']['Update'];
