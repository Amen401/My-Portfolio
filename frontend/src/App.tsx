import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router';
import { PublicLayout } from './components/layout/PublicLayout';
import { AdminLayout } from './components/layout/AdminLayout';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { SkeletonBlock } from './components/ui/Primitives';
import { Home } from './pages/public/Home';

// Route-level code splitting (Home stays eager for instant LCP)
const Projects = lazy(() => import('./pages/public/Projects').then((m) => ({ default: m.Projects })));
const ProjectDetails = lazy(() =>
  import('./pages/public/ProjectDetails').then((m) => ({ default: m.ProjectDetails })),
);
const Contact = lazy(() => import('./pages/public/Contact').then((m) => ({ default: m.Contact })));
const NotFound = lazy(() => import('./pages/public/NotFound').then((m) => ({ default: m.NotFound })));

const Login = lazy(() => import('./pages/admin/Login').then((m) => ({ default: m.Login })));
const Dashboard = lazy(() => import('./pages/admin/Dashboard').then((m) => ({ default: m.Dashboard })));
const ManageProjects = lazy(() =>
  import('./pages/admin/ManageProjects').then((m) => ({ default: m.ManageProjects })),
);
const ManageTechStack = lazy(() =>
  import('./pages/admin/ManageTechStack').then((m) => ({ default: m.ManageTechStack })),
);
const Messages = lazy(() => import('./pages/admin/Messages').then((m) => ({ default: m.Messages })));
const ProfileSettings = lazy(() =>
  import('./pages/admin/ProfileSettings').then((m) => ({ default: m.ProfileSettings })),
);

function PageFallback({ compact = false }: { compact?: boolean }) {
  return (
    <div
      className={compact ? 'space-y-4' : 'mx-auto max-w-[1160px] space-y-5 px-5 py-10 sm:px-6 sm:py-12'}
      aria-busy="true"
      aria-label="Loading page"
    >
      <SkeletonBlock className="h-9 w-48" />
      <SkeletonBlock className="h-56 w-full" />
      <div className="grid gap-4 sm:grid-cols-2">
        <SkeletonBlock className="h-32" />
        <SkeletonBlock className="h-32" />
      </div>
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      {/* Public Portfolio */}
      <Route element={<PublicLayout />}>
        <Route path="/" element={<Home />} />
        <Route
          path="/projects"
          element={
            <Suspense fallback={<PageFallback />}>
              <Projects />
            </Suspense>
          }
        />
        <Route
          path="/projects/:id"
          element={
            <Suspense fallback={<PageFallback />}>
              <ProjectDetails />
            </Suspense>
          }
        />
        <Route path="/contact" element={<Suspense fallback={<PageFallback />}><Contact /></Suspense>} />
        <Route path="/admin/login" element={<Suspense fallback={<PageFallback />}><Login /></Suspense>} />
        <Route path="*" element={<Suspense fallback={<PageFallback />}><NotFound /></Suspense>} />
      </Route>

      {/* Protected Admin Control Center */}
      <Route path="/admin" element={<ProtectedRoute />}>
        <Route index element={<Navigate to="/admin/dashboard" replace />} />
        <Route element={<AdminLayout />}>
          <Route
            path="dashboard"
            element={
              <Suspense fallback={<PageFallback compact />}>
                <Dashboard />
              </Suspense>
            }
          />
          <Route
            path="manage-projects"
            element={
              <Suspense fallback={<PageFallback compact />}>
                <ManageProjects />
              </Suspense>
            }
          />
          <Route
            path="tech-stack"
            element={
              <Suspense fallback={<PageFallback compact />}>
                <ManageTechStack />
              </Suspense>
            }
          />
          <Route
            path="messages"
            element={
              <Suspense fallback={<PageFallback compact />}>
                <Messages />
              </Suspense>
            }
          />
          <Route
            path="profile"
            element={
              <Suspense fallback={<PageFallback compact />}>
                <ProfileSettings />
              </Suspense>
            }
          />
        </Route>
      </Route>
    </Routes>
  );
}
