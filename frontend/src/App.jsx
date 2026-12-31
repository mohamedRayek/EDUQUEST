import { Route, Routes } from 'react-router-dom';
import { AuthProvider } from './lib/auth.jsx';
import RequireAuth from './components/RequireAuth.jsx';
import RequireEnrollment from './components/RequireEnrollment.jsx';
import AppShell from './components/AppShell.jsx';
import TeacherShell from './components/TeacherShell.jsx';

import Home from './pages/Home.jsx';
import Login from './pages/Login.jsx';
import Signup from './pages/Signup.jsx';
import Courses from './pages/Courses.jsx';
import CourseDetail from './pages/CourseDetail.jsx';
import Payment from './pages/Payment.jsx';
import WatchCourse from './pages/WatchCourse.jsx';
import StudentDashboard from './pages/StudentDashboard.jsx';
import StudentCourses from './pages/StudentCourses.jsx';
import Instructors from './pages/Instructors.jsx';
import Messages from './pages/Messages.jsx';
import Wishlist from './pages/Wishlist.jsx';
import Settings from './pages/Settings.jsx';
import TeacherDashboard from './pages/TeacherDashboard.jsx';
import TeacherCourses from './pages/TeacherCourses.jsx';
import TeacherEarnings from './pages/TeacherEarnings.jsx';
import UploadCourse from './pages/UploadCourse.jsx';
import QuestionBank from './pages/QuestionBank.jsx';
import ChoseLecture from './pages/ChoseLecture.jsx';
import CreateQuiz from './pages/CreateQuiz.jsx';
import Score from './pages/Score.jsx';
import Quiz from './pages/Quiz.jsx';
import NotFound from './pages/NotFound.jsx';

const studentTabs = [
  { to: '/student', label: 'Dashboard', end: true },
  { to: '/student/courses', label: 'Courses' },
  { to: '/student/instructors', label: 'Teachers' },
  { to: '/student/messages', label: 'Message' },
  { to: '/student/wishlist', label: 'Wishlist' },
  { to: '/student/settings', label: 'Settings' }
];

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        {/* public */}
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/courses" element={<Courses />} />
        <Route path="/course/:id" element={<CourseDetail />} />
        {/* signed in, and for the paid screens: enrolled in that course */}
        <Route
          path="/course/:id/payment"
          element={<RequireAuth><Payment /></RequireAuth>}
        />
        <Route
          path="/course/:id/watch"
          element={<RequireEnrollment><WatchCourse /></RequireEnrollment>}
        />
        <Route path="/quiz" element={<RequireAuth><Quiz /></RequireAuth>} />
        <Route path="/question-bank" element={<RequireAuth><QuestionBank /></RequireAuth>} />
        <Route path="/score" element={<RequireAuth><Score /></RequireAuth>} />
        <Route
          path="/teacher/lectures"
          element={<RequireAuth role="TEACHER"><ChoseLecture /></RequireAuth>}
        />
        <Route
          path="/teacher/create-quiz"
          element={<RequireAuth role="TEACHER"><CreateQuiz /></RequireAuth>}
        />

        {/* student shell */}
        <Route
          element={
            <RequireAuth>
              <AppShell tabs={studentTabs} subtitle="Student" />
            </RequireAuth>
          }
        >
          <Route path="/student" element={<StudentDashboard />} />
          <Route path="/student/courses" element={<StudentCourses />} />
          <Route path="/student/instructors" element={<Instructors />} />
          <Route path="/student/messages" element={<Messages />} />
          <Route path="/student/wishlist" element={<Wishlist />} />
          <Route path="/student/settings" element={<Settings />} />
  
        </Route>

        {/* instructor shell */}
        <Route
          element={
            <RequireAuth role="TEACHER">
              <TeacherShell />
            </RequireAuth>
          }
        >
          <Route path="/teacher" element={<TeacherDashboard />} />
          <Route path="/teacher/courses" element={<TeacherCourses />} />
          <Route path="/teacher/earnings" element={<TeacherEarnings />} />
          <Route path="/teacher/upload" element={<UploadCourse />} />
          <Route path="/teacher/messages" element={<Messages />} />
          <Route path="/teacher/settings" element={<Settings />} />
        </Route>

        <Route path="*" element={<NotFound />} />
      </Routes>
    </AuthProvider>
  );
}
