export const DEEPSEEK_MODELS = {
    fast: 'deepseek-v4-flash',
    reasoning: 'deepseek-v4-pro',
} as const;
export type DeepSeekModel = typeof DEEPSEEK_MODELS[keyof typeof DEEPSEEK_MODELS];
export const GEMINI_VISION_MODEL = 'gemini-3.5-flash-lite';
export type ModelPurpose = 'chat' | 'validation' | 'extraction' | 'summary';
const BY_PURPOSE: Record<ModelPurpose, DeepSeekModel> = {
    chat: DEEPSEEK_MODELS.fast,
    validation: DEEPSEEK_MODELS.reasoning,
    extraction: DEEPSEEK_MODELS.fast,
    summary: DEEPSEEK_MODELS.fast,
};
export function modelFor(purpose: ModelPurpose, env: NodeJS.ProcessEnv = process.env): string {
    const override = env.DEEPSEEK_MODEL_OVERRIDE?.trim();
    if (override)
        return override;
    return BY_PURPOSE[purpose];
}
