import { useNavigate } from 'react-router-dom';
import LoginPage from './LoginPage';

const LoginWrapper = () => {
  const navigate = useNavigate();
const handleLoginSuccess = (userOrRole) => {
  const role = typeof userOrRole === 'string' ? userOrRole : userOrRole.role;

  switch (role) {
    case 'student':
      navigate('/dashboard/student');
      break;
    case 'lender':
      navigate('/dashboard/lender');
      break;
    case 'admin':
      navigate('/dashboard/admin');
      break;
    default:
      console.warn("Unknown role:", role);
  }
};

  return <LoginPage onLoginSuccess={handleLoginSuccess} />;
};

export default LoginWrapper;
