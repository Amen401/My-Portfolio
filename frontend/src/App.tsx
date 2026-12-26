import { Navigate, Route, Routes } from 'react-router';
import { PublicLayout } from './components/layout/PublicLayout';
import { AdminLayout } from './components/layout/AdminLayout';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { Home } from './pages/public/Home';
import { Projects } from './pages/public/Projects';
import { ProjectDetails } from './pages/public/ProjectDetails';
import { Contact } from './pages/public/Contact';
import { NotFound } from './pages/public/NotFound';
import { Login } from './pages/admin/Login';
import { Dashboard } from './pages/admin/Dashboard';
import { ManageProjects } from './pages/admin/ManageProjects';
import { ManageTechStack } from './pages/admin/ManageTechStack';
import { Messages } from './pages/admin/Messages';
import { ProfileSettings } from './pages/admin/ProfileSettings';

export default function App() {
  return (
    <Routes>
      {/* Public Portfolio */}
      <Route element={<PublicLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/projects" element={<Projects />} />
        <Route path="/projects/:id" element={<ProjectDetails />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="*" element={<NotFound />} />
      </Route>

      {/* Admin Auth */}
      <Route path="/admin/login" element={<Login />} />

      {/* Protected Admin Control Center */}
      <Route path="/admin" element={<ProtectedRoute />}>
        <Route index element={<Navigate to="/admin/dashboard" replace />} />
        <Route element={<AdminLayout />}>
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="manage-projects" element={<ManageProjects />} />
          <Route path="tech-stack" element={<ManageTechStack />} />
          <Route path="messages" element={<Messages />} />
          <Route path="profile" element={<ProfileSettings />} />
        </Route>
      </Route>
    </Routes>
  );
}
