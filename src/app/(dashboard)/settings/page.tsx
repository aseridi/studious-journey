'use client';
import { useEffect, useState, useCallback } from 'react';
import { User, Calendar, Brain, Bell, Target, TrendingUp, Loader2, Save, Plus, X, CheckCircle, AlertCircle, Trash2, } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/Button';
import { timezones, learningStyles, learningStyleLabels, explanationDepths, explanationDepthLabels, calculateCurrentWeek, type LearningStyle, type ExplanationDepth, } from '@/lib/validations/profile';
import { DeleteAccountDialog } from '@/components/settings/DeleteAccountDialog';
import { cn } from '@/lib/utils';
import type { Profile, StudentContext } from '@/types/database';
type SettingsTab = 'profile' | 'semester' | 'learning' | 'notifications';
export default function SettingsPage() {
    const { user, profile: authProfile, signOut } = useAuth();
    const [activeTab, setActiveTab] = useState<SettingsTab>('profile');
    const [profile, setProfile] = useState<Profile | null>(null);
    const [context, setContext] = useState<StudentContext | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [saveSuccess, setSaveSuccess] = useState(false);
    const [error, setError] = useState('');
    const [showClearConfirm, setShowClearConfirm] = useState(false);
    const [isClearing, setIsClearing] = useState(false);
    const [fullName, setFullName] = useState('');
    const [timezone, setTimezone] = useState('America/New_York');
    const [notificationEmail, setNotificationEmail] = useState('');
    const [emailEnabled, setEmailEnabled] = useState(true);
    const [pushEnabled, setPushEnabled] = useState(true);
    const [reminderDaysBefore, setReminderDaysBefore] = useState(3);
    const [dailyDigest, setDailyDigest] = useState(false);
    const [semesterStartDate, setSemesterStartDate] = useState('');
    const [currentSemester, setCurrentSemester] = useState('');
    const [learningStyle, setLearningStyle] = useState<LearningStyle | ''>('');
    const [explanationDepth, setExplanationDepth] = useState<ExplanationDepth>('moderate');
    const [struggleAreas, setStruggleAreas] = useState<string[]>([]);
    const [strengthAreas, setStrengthAreas] = useState<string[]>([]);
    const [personalGoals, setPersonalGoals] = useState<string[]>([]);
    const [newStruggle, setNewStruggle] = useState('');
    const [newStrength, setNewStrength] = useState('');
    const [newGoal, setNewGoal] = useState('');
    const fetchData = useCallback(async () => {
        if (!user)
            return;
        try {
            const [profileRes, contextRes] = await Promise.all([
                fetch('/api/profile'),
                fetch('/api/context'),
            ]);
            const profileData = await profileRes.json();
            const contextData = await contextRes.json();
            if (profileRes.ok && profileData.profile) {
                setProfile(profileData.profile);
                setFullName(profileData.profile.full_name || '');
                setTimezone(profileData.profile.timezone || 'America/New_York');
                setNotificationEmail(profileData.profile.notification_email || '');
                setSemesterStartDate(profileData.profile.semester_start_date || '');
                setCurrentSemester(profileData.profile.current_semester || '');
                const notifPrefs = profileData.profile.notification_preferences as Record<string, unknown> || {};
                setEmailEnabled(notifPrefs.emailEnabled !== false);
                setPushEnabled(notifPrefs.pushEnabled !== false);
                setReminderDaysBefore(typeof notifPrefs.reminderDaysBefore === 'number' ? notifPrefs.reminderDaysBefore : 3);
                setDailyDigest(notifPrefs.dailyDigest === true);
            }
            if (contextRes.ok && contextData.context) {
                setContext(contextData.context);
                setLearningStyle(contextData.context.learning_style || '');
                setExplanationDepth(contextData.context.preferred_explanation_depth || 'moderate');
                setStruggleAreas(contextData.context.struggle_areas || []);
                setStrengthAreas(contextData.context.strength_areas || []);
                setPersonalGoals(contextData.context.personal_goals || []);
            }
        }
        catch (error) {
            console.error('Error fetching settings:', error);
        }
        finally {
            setIsLoading(false);
        }
    }, [user]);
    useEffect(() => {
        fetchData();
    }, [fetchData]);
    const showSaveSuccess = () => {
        setSaveSuccess(true);
        setTimeout(() => setSaveSuccess(false), 3000);
    };
    const saveProfile = async () => {
        setIsSaving(true);
        setError('');
        try {
            const response = await fetch('/api/profile', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    fullName,
                    timezone,
                    notificationEmail,
                    notificationPreferences: {
                        emailEnabled,
                        pushEnabled,
                        reminderDaysBefore,
                        dailyDigest,
                    },
                }),
            });
            const data = await response.json();
            if (!response.ok) {
                setError(data.error || 'Failed to save profile');
                return;
            }
            setProfile(data.profile);
            showSaveSuccess();
        }
        catch (error) {
            setError('Failed to save profile');
        }
        finally {
            setIsSaving(false);
        }
    };
    const saveSemester = async () => {
        setIsSaving(true);
        setError('');
        try {
            const response = await fetch('/api/profile', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    semesterStartDate,
                    currentSemester,
                }),
            });
            const data = await response.json();
            if (!response.ok) {
                setError(data.error || 'Failed to save semester settings');
                return;
            }
            setProfile(data.profile);
            showSaveSuccess();
        }
        catch (error) {
            setError('Failed to save semester settings');
        }
        finally {
            setIsSaving(false);
        }
    };
    const saveLearningPreferences = async () => {
        setIsSaving(true);
        setError('');
        try {
            const response = await fetch('/api/context', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    learningStyle: learningStyle || undefined,
                    preferredExplanationDepth: explanationDepth,
                    struggleAreas,
                    strengthAreas,
                    personalGoals,
                }),
            });
            const data = await response.json();
            if (!response.ok) {
                setError(data.error || 'Failed to save learning preferences');
                return;
            }
            setContext(data.context);
            showSaveSuccess();
        }
        catch (error) {
            setError('Failed to save learning preferences');
        }
        finally {
            setIsSaving(false);
        }
    };
    const addItem = (type: 'struggle' | 'strength' | 'goal') => {
        if (type === 'struggle' && newStruggle.trim()) {
            setStruggleAreas([...struggleAreas, newStruggle.trim()]);
            setNewStruggle('');
        }
        else if (type === 'strength' && newStrength.trim()) {
            setStrengthAreas([...strengthAreas, newStrength.trim()]);
            setNewStrength('');
        }
        else if (type === 'goal' && newGoal.trim()) {
            setPersonalGoals([...personalGoals, newGoal.trim()]);
            setNewGoal('');
        }
    };
    const removeItem = (type: 'struggle' | 'strength' | 'goal', index: number) => {
        if (type === 'struggle') {
            setStruggleAreas(struggleAreas.filter((_, i) => i !== index));
        }
        else if (type === 'strength') {
            setStrengthAreas(strengthAreas.filter((_, i) => i !== index));
        }
        else if (type === 'goal') {
            setPersonalGoals(personalGoals.filter((_, i) => i !== index));
        }
    };
    const clearAllData = async () => {
        setIsClearing(true);
        setError('');
        try {
            const response = await fetch('/api/user/clear-data', {
                method: 'POST',
            });
            const data = await response.json();
            if (!response.ok) {
                setError(data.error || 'Failed to clear data');
                return;
            }
            window.location.reload();
        }
        catch (error) {
            setError('Failed to clear data');
        }
        finally {
            setIsClearing(false);
            setShowClearConfirm(false);
        }
    };
    const calculatedWeek = semesterStartDate ? calculateCurrentWeek(semesterStartDate) : null;
    const tabs = [
        { id: 'profile' as const, label: 'Profile', icon: User },
        { id: 'semester' as const, label: 'Semester', icon: Calendar },
        { id: 'learning' as const, label: 'Learning', icon: Brain },
        { id: 'notifications' as const, label: 'Notifications', icon: Bell },
    ];
    if (isLoading) {
        return (<div className="flex items-center justify-center py-20">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600"/>
      </div>);
    }
    return (<div className="max-w-4xl mx-auto space-y-6">

      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Settings</h1>
        <p className="text-gray-600 dark:text-gray-400 mt-1">
          Manage your profile, preferences, and study settings
        </p>
      </div>

      {saveSuccess && (<div className="flex items-center gap-2 p-3 bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400 rounded-lg">
          <CheckCircle className="w-5 h-5"/>
          Settings saved successfully!
        </div>)}

      {error && (<div className="flex items-center gap-2 p-3 bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-400 rounded-lg">
          <AlertCircle className="w-5 h-5"/>
          {error}
        </div>)}

      <div className="border-b dark:border-gray-700">
        <div className="flex gap-1 -mb-px">
          {tabs.map((tab) => (<button key={tab.id} onClick={() => setActiveTab(tab.id)} className={cn('flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors', activeTab === tab.id
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200')}>
              <tab.icon className="w-4 h-4"/>
              {tab.label}
            </button>))}
        </div>
      </div>

      {activeTab === 'profile' && (<div className="bg-white dark:bg-gray-800 rounded-xl border dark:border-gray-700 p-6 space-y-6">
          <div>
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Profile Information</h2>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Full Name
                </label>
                <input type="text" value={fullName} onChange={(e) => setFullName(e.target.value)} className="w-full max-w-md px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-800 dark:border-gray-600 dark:text-white" placeholder="Your name"/>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Email
                </label>
                <input type="email" value={user?.email || ''} disabled className="w-full max-w-md px-4 py-2 border rounded-lg bg-gray-50 dark:bg-gray-900 text-gray-500 dark:text-gray-400 dark:border-gray-600"/>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  Email cannot be changed here
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Timezone
                </label>
                <select value={timezone} onChange={(e) => setTimezone(e.target.value)} className="w-full max-w-md px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-800 dark:border-gray-600 dark:text-white">
                  {timezones.map((tz) => (<option key={tz} value={tz}>
                      {tz.replace(/_/g, ' ')}
                    </option>))}
                </select>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t dark:border-gray-700 flex justify-end">
            <Button onClick={saveProfile} disabled={isSaving} className="gap-2">
              {isSaving ? (<Loader2 className="w-4 h-4 animate-spin"/>) : (<Save className="w-4 h-4"/>)}
              Save Changes
            </Button>
          </div>
        </div>)}

      {activeTab === 'semester' && (<div className="bg-white dark:bg-gray-800 rounded-xl border dark:border-gray-700 p-6 space-y-6">
          <div>
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Semester Setup</h2>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Semester Start Date
                </label>
                <input type="date" value={semesterStartDate} onChange={(e) => setSemesterStartDate(e.target.value)} className="w-full max-w-md px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-800 dark:border-gray-600 dark:text-white"/>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  Used to calculate your current week in the semester
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Semester Name (optional)
                </label>
                <input type="text" value={currentSemester} onChange={(e) => setCurrentSemester(e.target.value)} className="w-full max-w-md px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-800 dark:border-gray-600 dark:text-white" placeholder="e.g., Fall 2024, Spring 2025"/>
              </div>

              {calculatedWeek && (<div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
                      <TrendingUp className="w-5 h-5 text-blue-600"/>
                    </div>
                    <div>
                      <p className="font-medium text-blue-900 dark:text-blue-300">
                        Currently Week {calculatedWeek}
                      </p>
                      <p className="text-sm text-blue-700 dark:text-blue-400">
                        Based on your semester start date
                      </p>
                    </div>
                  </div>
                </div>)}
            </div>
          </div>

          <div className="pt-4 border-t dark:border-gray-700 flex justify-end">
            <Button onClick={saveSemester} disabled={isSaving} className="gap-2">
              {isSaving ? (<Loader2 className="w-4 h-4 animate-spin"/>) : (<Save className="w-4 h-4"/>)}
              Save Semester Settings
            </Button>
          </div>
        </div>)}

      {activeTab === 'learning' && (<div className="space-y-6">

          <div className="bg-white dark:bg-gray-800 rounded-xl border dark:border-gray-700 p-6 space-y-6">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Learning Preferences</h2>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Learning Style
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {learningStyles.map((style) => (<button key={style} onClick={() => setLearningStyle(style)} className={cn('px-4 py-3 rounded-lg border text-left transition-colors', learningStyle === style
                    ? 'bg-blue-50 dark:bg-blue-900/20 border-blue-500 text-blue-700 dark:text-blue-400'
                    : 'bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700')}>
                      <p className="font-medium">{style.replace('_', '/')}</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                        {learningStyleLabels[style].split('(')[1]?.replace(')', '') || ''}
                      </p>
                    </button>))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Explanation Depth Preference
                </label>
                <select value={explanationDepth} onChange={(e) => setExplanationDepth(e.target.value as ExplanationDepth)} className="w-full max-w-md px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-800 dark:border-gray-600 dark:text-white">
                  {explanationDepths.map((depth) => (<option key={depth} value={depth}>
                      {explanationDepthLabels[depth]}
                    </option>))}
                </select>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  How detailed should AI explanations be?
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-xl border dark:border-gray-700 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Struggle Areas</h2>
                <p className="text-sm text-gray-500 dark:text-gray-400">Topics you find challenging</p>
              </div>
            </div>

            <div className="flex gap-2">
              <input type="text" value={newStruggle} onChange={(e) => setNewStruggle(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addItem('struggle')} className="flex-1 px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-800 dark:border-gray-600 dark:text-white" placeholder="e.g., Calculus, Organic Chemistry"/>
              <Button onClick={() => addItem('struggle')} variant="outline" className="gap-1">
                <Plus className="w-4 h-4"/>
                Add
              </Button>
            </div>

            {struggleAreas.length > 0 && (<div className="flex flex-wrap gap-2">
                {struggleAreas.map((area, index) => (<span key={index} className="inline-flex items-center gap-1 px-3 py-1 bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-400 rounded-full text-sm">
                    {area}
                    <button onClick={() => removeItem('struggle', index)} className="p-0.5 hover:bg-red-100 dark:hover:bg-red-900/30 rounded-full">
                      <X className="w-3 h-3"/>
                    </button>
                  </span>))}
              </div>)}
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-xl border dark:border-gray-700 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Strength Areas</h2>
                <p className="text-sm text-gray-500 dark:text-gray-400">Topics you&apos;re confident in</p>
              </div>
            </div>

            <div className="flex gap-2">
              <input type="text" value={newStrength} onChange={(e) => setNewStrength(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addItem('strength')} className="flex-1 px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-800 dark:border-gray-600 dark:text-white" placeholder="e.g., Programming, Statistics"/>
              <Button onClick={() => addItem('strength')} variant="outline" className="gap-1">
                <Plus className="w-4 h-4"/>
                Add
              </Button>
            </div>

            {strengthAreas.length > 0 && (<div className="flex flex-wrap gap-2">
                {strengthAreas.map((area, index) => (<span key={index} className="inline-flex items-center gap-1 px-3 py-1 bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400 rounded-full text-sm">
                    {area}
                    <button onClick={() => removeItem('strength', index)} className="p-0.5 hover:bg-green-100 dark:hover:bg-green-900/30 rounded-full">
                      <X className="w-3 h-3"/>
                    </button>
                  </span>))}
              </div>)}
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-xl border dark:border-gray-700 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center gap-2">
                  <Target className="w-5 h-5"/>
                  Personal Goals
                </h2>
                <p className="text-sm text-gray-500 dark:text-gray-400">What do you want to achieve?</p>
              </div>
            </div>

            <div className="flex gap-2">
              <input type="text" value={newGoal} onChange={(e) => setNewGoal(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addItem('goal')} className="flex-1 px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-800 dark:border-gray-600 dark:text-white" placeholder="e.g., Maintain 3.5 GPA, Master Python"/>
              <Button onClick={() => addItem('goal')} variant="outline" className="gap-1">
                <Plus className="w-4 h-4"/>
                Add
              </Button>
            </div>

            {personalGoals.length > 0 && (<div className="flex flex-wrap gap-2">
                {personalGoals.map((goal, index) => (<span key={index} className="inline-flex items-center gap-1 px-3 py-1 bg-purple-50 dark:bg-purple-900/20 text-purple-700 dark:text-purple-400 rounded-full text-sm">
                    {goal}
                    <button onClick={() => removeItem('goal', index)} className="p-0.5 hover:bg-purple-100 dark:hover:bg-purple-900/30 rounded-full">
                      <X className="w-3 h-3"/>
                    </button>
                  </span>))}
              </div>)}
          </div>

          <div className="flex justify-end">
            <Button onClick={saveLearningPreferences} disabled={isSaving} className="gap-2">
              {isSaving ? (<Loader2 className="w-4 h-4 animate-spin"/>) : (<Save className="w-4 h-4"/>)}
              Save Learning Preferences
            </Button>
          </div>
        </div>)}

      {activeTab === 'notifications' && (<div className="bg-white dark:bg-gray-800 rounded-xl border dark:border-gray-700 p-6 space-y-6">
          <div>
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Notification Preferences</h2>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Notification Email (optional)
                </label>
                <input type="email" value={notificationEmail} onChange={(e) => setNotificationEmail(e.target.value)} className="w-full max-w-md px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-800 dark:border-gray-600 dark:text-white" placeholder="Different email for notifications"/>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  Leave empty to use your account email
                </p>
              </div>

              <div className="space-y-3 pt-4">
                <label className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-lg cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors">
                  <div>
                    <p className="font-medium text-gray-900 dark:text-white">Email Notifications</p>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Receive notifications via email</p>
                  </div>
                  <input type="checkbox" checked={emailEnabled} onChange={(e) => setEmailEnabled(e.target.checked)} className="w-5 h-5 rounded text-blue-600 focus:ring-blue-500"/>
                </label>

                <label className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-lg cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors">
                  <div>
                    <p className="font-medium text-gray-900 dark:text-white">Push Notifications</p>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Browser push notifications</p>
                  </div>
                  <input type="checkbox" checked={pushEnabled} onChange={(e) => setPushEnabled(e.target.checked)} className="w-5 h-5 rounded text-blue-600 focus:ring-blue-500"/>
                </label>

                <label className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-lg cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors">
                  <div>
                    <p className="font-medium text-gray-900 dark:text-white">Daily Digest</p>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Get a daily summary of upcoming tasks</p>
                  </div>
                  <input type="checkbox" checked={dailyDigest} onChange={(e) => setDailyDigest(e.target.checked)} className="w-5 h-5 rounded text-blue-600 focus:ring-blue-500"/>
                </label>
              </div>

              <div className="pt-4">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Remind me before assignments are due
                </label>
                <select value={reminderDaysBefore} onChange={(e) => setReminderDaysBefore(parseInt(e.target.value))} className="w-full max-w-md px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-800 dark:border-gray-600 dark:text-white">
                  <option value={1}>1 day before</option>
                  <option value={2}>2 days before</option>
                  <option value={3}>3 days before</option>
                  <option value={5}>5 days before</option>
                  <option value={7}>1 week before</option>
                  <option value={14}>2 weeks before</option>
                </select>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t dark:border-gray-700 flex justify-end">
            <Button onClick={saveProfile} disabled={isSaving} className="gap-2">
              {isSaving ? (<Loader2 className="w-4 h-4 animate-spin"/>) : (<Save className="w-4 h-4"/>)}
              Save Notification Settings
            </Button>
          </div>
        </div>)}

      <div className="bg-white dark:bg-gray-800 rounded-xl border border-red-200 dark:border-red-900 p-6">
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-lg font-semibold text-red-900 dark:text-red-400 flex items-center gap-2">
              <AlertCircle className="w-5 h-5"/>
              Danger Zone
            </h2>
            <p className="text-sm text-red-700 dark:text-red-500 mt-1">
              Irreversible and destructive actions
            </p>
          </div>
        </div>

        <div className="mt-4 pt-4 border-t border-red-200 dark:border-red-900">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <h3 className="font-medium text-gray-900 dark:text-white">Clear All Data</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                Delete all courses, assignments, materials, calendar events, and notifications. Your account will remain active.
              </p>
            </div>
            <Button onClick={() => setShowClearConfirm(true)} variant="danger" className="ml-4 gap-2 flex-shrink-0">
              <Trash2 className="w-4 h-4"/>
              Clear All
            </Button>
          </div>
        </div>

        <div className="mt-4 pt-4 border-t border-red-200 dark:border-red-900">
          <DeleteAccountDialog email={user?.email ?? ''} onDeleted={async () => {
            await signOut();
            window.location.href = '/';
        }}/>
        </div>
      </div>

      {showClearConfirm && (<div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl max-w-md w-full p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-3 bg-red-100 dark:bg-red-900/30 rounded-full">
                <AlertCircle className="w-6 h-6 text-red-600 dark:text-red-400"/>
              </div>
              <div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                  Clear All Data?
                </h3>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  This action cannot be undone
                </p>
              </div>
            </div>

            <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-900 rounded-lg p-4 mb-6">
              <p className="text-sm text-red-900 dark:text-red-400 font-medium mb-2">
                This will permanently delete:
              </p>
              <ul className="text-sm text-red-800 dark:text-red-500 space-y-1 ml-4 list-disc">
                <li>All courses and course materials</li>
                <li>All assignments and submissions</li>
                <li>All calendar events</li>
                <li>All notifications</li>
                <li>All chat history</li>
                <li>All uploaded files</li>
              </ul>
            </div>

            <div className="flex gap-3">
              <Button onClick={() => setShowClearConfirm(false)} variant="outline" disabled={isClearing} className="flex-1">
                Cancel
              </Button>
              <Button onClick={clearAllData} variant="danger" disabled={isClearing} className="flex-1 gap-2">
                {isClearing ? (<>
                    <Loader2 className="w-4 h-4 animate-spin"/>
                    Clearing...
                  </>) : (<>
                    <Trash2 className="w-4 h-4"/>
                    Yes, Clear All Data
                  </>)}
              </Button>
            </div>
          </div>
        </div>)}
    </div>);
}
