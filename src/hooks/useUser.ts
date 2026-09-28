import { useAuth } from '@/contexts/AuthContext';
export function useUser() {
    const { user, isLoading } = useAuth();
    return { user, isLoading };
}
export function useProfile() {
    const { profile, isLoading, refreshProfile } = useAuth();
    return { profile, isLoading, refreshProfile };
}
export function useIsAuthenticated() {
    const { user, isLoading } = useAuth();
    return { isAuthenticated: !!user, isLoading };
}
export function useSignOut() {
    const { signOut } = useAuth();
    return signOut;
}
