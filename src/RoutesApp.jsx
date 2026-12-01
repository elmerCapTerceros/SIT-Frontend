import { Navigate, Route, Routes } from 'react-router-dom';
import Navbar from './Components/Navbar/Navbar';
import Login from './Components/Login/Login';
import Home from './Home/Home';
import NuevaSolicitud from './Pages/Funcionario/nuevaSolicitud';
import MisSolicitudes from './Pages/Funcionario/MisSolicitudes';
import RegistroDeUsuario from './Pages/RegistroDeUsuario/RegistroDeUsuario';
import SolicitudesRecibidas from './Pages/Supervisor/SolicitudesRecividas';
import ReportesSupervisor from './Pages/Supervisor/ReportesSupervisor';
import AvisoSupervisor from './Pages/Supervisor/AvisoSupervisor';
import AsignacionTecnico from './Pages/Tecnico/AsignacionTecnico';
import NotFound from './Pages/NotFound/NotFound';
import InfoTecnicos from './Pages/Supervisor/InfoTecnicos';
import Reportes from './Pages/Tecnico/Reportes';
import VerDetalleSolicitud from './Pages/Tecnico/VerDetalleSolicitud';
import SolicitudExtraOrdinaria from './Pages/Supervisor/SolicitudExtraOrdinaria';
import ReporteTrabajo from './Pages/Tecnico/Reportetrabajo';
import DashboardSupervisor from './Pages/Supervisor/DashboardSupervisor';
import ListarUsuarios from './Pages/Supervisor/ListarUsuarios';



const ProtectedRoute = ({ children }) => (
  localStorage.getItem('token') ? children : <Navigate to="/login" replace />
);

const PrivateLayout = ({ children }) => <><Navbar />{children}</>;
const defaultRoute = localStorage.getItem('primerIngreso') === 'true' ? '/login' : '/home';

const RoutesApp = () => (
  <Routes>
    <Route path="/" element={<Navigate to={localStorage.getItem('token') ? defaultRoute : '/login'} replace />} />
    <Route path="/login" element={<Login />} />
    <Route path="/registro-usuario" element={<ProtectedRoute><RegistroDeUsuario /></ProtectedRoute>} />
    <Route path="/Iniciar_Sesion" element={<Navigate to="/login" replace />} />
    <Route path="/home" element={<ProtectedRoute><PrivateLayout><Home /></PrivateLayout></ProtectedRoute>} />
    <Route path="/nueva-solicitud" element={<ProtectedRoute><PrivateLayout><NuevaSolicitud /></PrivateLayout></ProtectedRoute>} />
    <Route path="/mis-solicitudes" element={<ProtectedRoute><PrivateLayout><MisSolicitudes /></PrivateLayout></ProtectedRoute>} />
    <Route path="/nuevaSolicitud" element={<Navigate to="/nueva-solicitud" replace />} />
    <Route path="/solicitudes-tecnico" element={<ProtectedRoute><PrivateLayout><SolicitudesRecibidas /></PrivateLayout></ProtectedRoute>} />
    <Route path="/ReportesSupervisor" element={<ProtectedRoute><PrivateLayout><ReportesSupervisor /></PrivateLayout></ProtectedRoute>} />
    <Route path="/AvisoSupervisor" element={<ProtectedRoute><PrivateLayout><AvisoSupervisor /></PrivateLayout></ProtectedRoute>} />
    <Route path="/DashboardSupervisor" element={<ProtectedRoute><PrivateLayout><DashboardSupervisor /></PrivateLayout></ProtectedRoute>} />
    <Route path="/asignacion-tecnico" element={<ProtectedRoute><PrivateLayout><AsignacionTecnico /></PrivateLayout></ProtectedRoute>} />
    <Route path="/Reportes" element={<ProtectedRoute><PrivateLayout><Reportes /></PrivateLayout></ProtectedRoute>} />
    <Route path="*" element={<NotFound />} />
    <Route path="/detalleSolicitud" element={<ProtectedRoute><PrivateLayout><VerDetalleSolicitud /></PrivateLayout></ProtectedRoute>} />
    <Route path="/tecnicos" element={<ProtectedRoute><PrivateLayout><InfoTecnicos /></PrivateLayout></ProtectedRoute>} />
    <Route path="/tecnicos/registrar" element={<ProtectedRoute><PrivateLayout><ListarUsuarios /></PrivateLayout></ProtectedRoute>} />
        <Route path="/solicitud-extraordinaria" element={<ProtectedRoute><PrivateLayout><SolicitudExtraOrdinaria /></PrivateLayout></ProtectedRoute>} />
         <Route path="/reporte-trabajo" element={<ProtectedRoute><PrivateLayout><ReporteTrabajo /></PrivateLayout></ProtectedRoute>} />
  </Routes>
);

export default RoutesApp;
