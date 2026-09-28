import Link from 'next/link';
import { BookOpen, Calendar, MessageSquare, Bell, Upload, CheckCircle, Sparkles, ArrowRight } from 'lucide-react';
export default function HomePage() {
    return (<div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50">

      <header className="border-b bg-white/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-2">
              <div className="p-2 bg-blue-600 rounded-lg">
                <BookOpen className="w-6 h-6 text-white"/>
              </div>
              <span className="text-xl font-bold text-gray-900">StudyBuddy</span>
            </div>
            <nav className="flex items-center gap-4">
              <Link href="/login" className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium transition-colors">
                Log in
              </Link>
            </nav>
          </div>
        </div>
      </header>

      <section className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm font-medium mb-6">
            <Sparkles className="w-4 h-4"/>
            AI-Powered Learning Companion
          </div>

          <h1 className="text-5xl sm:text-6xl font-bold text-gray-900 mb-6">
            Your Study Buddy That
            <span className="text-blue-600"> Actually Knows You</span>
          </h1>

          <p className="text-xl text-gray-600 mb-8 max-w-2xl mx-auto">
            An AI tutor that tracks your courses, deadlines, and progress.
            Get personalized help and smart reminders that won&apos;t stop until you&apos;ve done the work.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link href="/login" className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium transition-colors">
              Sign In
              <ArrowRight className="w-4 h-4"/>
            </Link>
            <Link href="#features" className="px-6 py-3 text-gray-600 hover:text-gray-900 font-medium">
              See how it works
            </Link>
          </div>
        </div>
      </section>

      <section id="features" className="py-20 px-4 sm:px-6 lg:px-8 bg-white">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              Everything You Need to Stay on Track
            </h2>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto">
              Built for students who want accountability, not just another to-do list.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">

            <div className="p-6 rounded-xl border bg-gradient-to-br from-blue-50 to-white">
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mb-4">
                <MessageSquare className="w-6 h-6 text-blue-600"/>
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">
                Context-Aware Chat
              </h3>
              <p className="text-gray-600">
                Your AI knows your courses, deadlines, and what you&apos;re struggling with.
                Ask anything and get personalized help.
              </p>
            </div>

            <div className="p-6 rounded-xl border bg-gradient-to-br from-purple-50 to-white">
              <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center mb-4">
                <Upload className="w-6 h-6 text-purple-600"/>
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">
                Smart Content Parsing
              </h3>
              <p className="text-gray-600">
                Paste professor announcements or upload PDFs. We automatically extract dates,
                topics, and action items.
              </p>
            </div>

            <div className="p-6 rounded-xl border bg-gradient-to-br from-orange-50 to-white">
              <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center mb-4">
                <Bell className="w-6 h-6 text-orange-600"/>
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">
                Accountability Reminders
              </h3>
              <p className="text-gray-600">
                Notifications that won&apos;t stop until you submit actual work.
                No more &quot;I&apos;ll do it later&quot; - we hold you accountable.
              </p>
            </div>

            <div className="p-6 rounded-xl border bg-gradient-to-br from-green-50 to-white">
              <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center mb-4">
                <CheckCircle className="w-6 h-6 text-green-600"/>
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">
                Work Validation
              </h3>
              <p className="text-gray-600">
                Submit your work and our AI validates it&apos;s substantial.
                No gaming the system with placeholder text.
              </p>
            </div>

            <div className="p-6 rounded-xl border bg-gradient-to-br from-indigo-50 to-white">
              <div className="w-12 h-12 bg-indigo-100 rounded-lg flex items-center justify-center mb-4">
                <Calendar className="w-6 h-6 text-indigo-600"/>
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">
                Unified Calendar
              </h3>
              <p className="text-gray-600">
                All your classes, deadlines, and study sessions in one place.
                Auto-generated from your course materials.
              </p>
            </div>

            <div className="p-6 rounded-xl border bg-gradient-to-br from-pink-50 to-white">
              <div className="w-12 h-12 bg-pink-100 rounded-lg flex items-center justify-center mb-4">
                <Sparkles className="w-6 h-6 text-pink-600"/>
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">
                Progress Tracking
              </h3>
              <p className="text-gray-600">
                We remember what you&apos;ve learned and struggled with.
                Your AI tutor gets better the more you use it.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              The Accountability Loop
            </h2>
            <p className="text-lg text-gray-600">
              A system designed to make sure you actually do the work.
            </p>
          </div>

          <div className="space-y-8">
            <div className="flex gap-6 items-start">
              <div className="flex-shrink-0 w-10 h-10 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold">
                1
              </div>
              <div>
                <h3 className="text-xl font-semibold text-gray-900 mb-1">
                  Add Your Assignment
                </h3>
                <p className="text-gray-600">
                  Paste an announcement or create a task. We&apos;ll extract the due date and start reminding you.
                </p>
              </div>
            </div>

            <div className="flex gap-6 items-start">
              <div className="flex-shrink-0 w-10 h-10 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold">
                2
              </div>
              <div>
                <h3 className="text-xl font-semibold text-gray-900 mb-1">
                  Reminders Begin
                </h3>
                <p className="text-gray-600">
                  You&apos;ll get increasingly urgent notifications as the deadline approaches.
                  Clicking &quot;dismiss&quot; doesn&apos;t stop them.
                </p>
              </div>
            </div>

            <div className="flex gap-6 items-start">
              <div className="flex-shrink-0 w-10 h-10 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold">
                3
              </div>
              <div>
                <h3 className="text-xl font-semibold text-gray-900 mb-1">
                  Submit Your Work
                </h3>
                <p className="text-gray-600">
                  Paste your code, essay draft, or notes. Our AI validates it&apos;s real work, not placeholder text.
                </p>
              </div>
            </div>

            <div className="flex gap-6 items-start">
              <div className="flex-shrink-0 w-10 h-10 rounded-full bg-green-600 text-white flex items-center justify-center font-bold">
                ✓
              </div>
              <div>
                <h3 className="text-xl font-semibold text-gray-900 mb-1">
                  Peace and Quiet
                </h3>
                <p className="text-gray-600">
                  Once validated, reminders stop. You&apos;ve earned it. Now keep going!
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-blue-600">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl font-bold text-white mb-4">
            Ready to Actually Get Things Done?
          </h2>
          <p className="text-xl text-blue-100 mb-8">
            Join students who&apos;ve stopped procrastinating and started achieving.
          </p>
          <Link href="/login" className="inline-flex items-center gap-2 px-8 py-4 bg-white text-blue-600 rounded-lg hover:bg-blue-50 font-semibold transition-colors">
            Sign In to Get Started
            <ArrowRight className="w-5 h-5"/>
          </Link>
        </div>
      </section>

      <footer className="py-8 px-4 sm:px-6 lg:px-8 border-t bg-white">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-blue-600"/>
            <span className="font-semibold text-gray-900">StudyBuddy</span>
          </div>
          <div className="flex items-center gap-5 text-sm text-gray-500">
            <Link href="/privacy" className="hover:text-gray-900 transition-colors">Privacy</Link>
            <Link href="/terms" className="hover:text-gray-900 transition-colors">Terms</Link>
            <span className="hidden sm:inline">Built by students, for students.</span>
          </div>
        </div>
      </footer>
    </div>);
}
