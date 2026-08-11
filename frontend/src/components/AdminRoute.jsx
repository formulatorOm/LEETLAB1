import { Navigate, Outlet } from "react-router-dom";
import { useAuthStore } from "../store/useAuthStore";
import PageLoader from "./PageLoader";

const AdminRoute = () => {
    const {authUser , isCheckingAuth} = useAuthStore()

     if (isCheckingAuth) {
      return <PageLoader />;
    }
  
    if(!authUser || authUser.role !== "ADMIN"){
        return <Navigate to="/"/>;
    }

  return <Outlet/>
}

export default AdminRoute