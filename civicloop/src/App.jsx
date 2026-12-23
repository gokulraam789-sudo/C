import { Navigate, Route, Routes } from 'react-router-dom';
import { PublicLayout, RequireRole } from './components/Layouts';
import { useAuth } from './context/AuthContext';
import { homePath } from './utils/helpers';
import InstallPrompt from './components/InstallPrompt';
import OfflineBanner from './components/OfflineBanner';

import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import CitizenDashboard from './pages/citizen/CitizenDashboard';
import ReportIssue from './pages/citizen/ReportIssue';
import MyComplaints from './pages/citizen/MyComplaints';
import CitizenComplaintDetails from './pages/citizen/CitizenComplaintDetails';
import NearbyMap from './pages/citizen/NearbyMap';
import Notifications from './pages/citizen/Notifications';
import Profile from './pages/citizen/Profile';
import DepartmentDashboard from './pages/department/DepartmentDashboard';
import DepartmentComplaints from './pages/department/DepartmentComplaints';
import DepartmentComplaintDetails from './pages/department/DepartmentComplaintDetails';
import DepartmentPerformance from './pages/department/DepartmentPerformance';
import NearbyComplaints from './pages/department/NearbyComplaints';
import AdminOverview from './pages/admin/AdminOverview';
import ManageComplaints from './pages/admin/ManageComplaints';
import AdminComplaintDetails from './pages/admin/AdminComplaintDetails';
import ManageDepartments from './pages/admin/ManageDepartments';
import ManageUsers from './pages/admin/ManageUsers';
import Settings from './pages/admin/Settings';
import AccountCreationHistory from './pages/admin/AccountCreationHistory';
import AdminComplaints from './pages/admin/AdminComplaints';
import FakeComplaints from './pages/admin/FakeComplaints';
import PublicDashboard from './pages/public/PublicDashboard';
import PublicMap from './pages/public/PublicMap';

function Home() {
  const { user } = useAuth();
  return <Navigate to={user ? homePath(user.role) : '/public'} replace />;
}
function NotFound() {
  return (
    <div className="mx-auto max-w-md p-10 text-center">
      <h1 className="text-2xl font-bold">Page not found</h1>
      <p className="mt-2 text-sm text-gray-600">The page you are looking for does not exist.</p>
      <a href="/" className="btn btn-primary mt-4">Go to home</a>
    </div>
  );
}

export default function App() {
  return (
    <>
    <OfflineBanner />
    <InstallPrompt />
    <Routes>
      <Route path="/" element={<Home />} />
      {/* Authentication */}
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      {/* Citizen */}
      <Route element={<RequireRole roles={['citizen']} />}>
        <Route path="/citizen" element={<CitizenDashboard />} />
        <Route path="/citizen/report" element={<ReportIssue />} />
        <Route path="/citizen/complaints" element={<MyComplaints />} />
        <Route path="/citizen/complaints/:id" element={<CitizenComplaintDetails />} />
        <Route path="/citizen/map" element={<NearbyMap />} />
        <Route path="/citizen/notifications" element={<Notifications />} />
        <Route path="/citizen/profile" element={<Profile />} />
      </Route>
      {/* Department */}
      <Route element={<RequireRole roles={['department']} />}>
        <Route path="/department" element={<DepartmentDashboard />} />
        <Route path="/department/complaints" element={<DepartmentComplaints />} />
        <Route path="/department/complaints/:id" element={<DepartmentComplaintDetails />} />
        <Route path="/department/performance" element={<DepartmentPerformance />} />
        <Route path="/department/notifications" element={<Notifications />} />
        <Route path="/department/nearby" element={<NearbyComplaints />} />
      </Route>
      {/* Administrator */}
      <Route element={<RequireRole roles={['admin']} />}>
        <Route path="/admin" element={<AdminOverview />} />
        <Route path="/admin/complaints" element={<ManageComplaints />} />
        <Route path="/admin/complaints/:id" element={<AdminComplaintDetails />} />
        <Route path="/admin/departments" element={<ManageDepartments />} />
        <Route path="/admin/users" element={<ManageUsers />} />
        <Route path="/admin/account-history" element={<AccountCreationHistory />} />
        <Route path="/admin/all-complaints" element={<AdminComplaints />} />
        <Route path="/admin/fake-complaints" element={<FakeComplaints />} />   
        <Route path="/admin/settings" element={<Settings />} />
        <Route path="/admin/notifications" element={<Notifications />} />
      </Route>
      {/* Public (no login) */}
      <Route element={<PublicLayout />}>
        <Route path="/public" element={<PublicDashboard />} />
        <Route path="/public/map" element={<PublicMap />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
    </>
  );
}
