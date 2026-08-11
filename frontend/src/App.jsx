import React, { useEffect } from "react";
import {Routes,Route, Navigate} from "react-router-dom";
import { Toaster } from "react-hot-toast";
import HomePage from "./page/HomePage";
import loginPage from "./page/loginPage";
import signUppage from "./page/signUppage";
import { useAuthStore } from "./store/useAuthStore";
import { Layout } from "lucide-react";
import PageLoader from "./components/PageLoader";
const App = () =>{
  const {authUser,checkAuth,isCheckingAuth} = useAuthStore();
 
useEffect(() =>{
  checkAuth();

},[checkAuth])
if(isCheckingAuth && !authUser){
  return <PageLoader/>
}
  return (
    <div className="flex flex-col items-center justify-start">
      <Toaster />
      <Routes>
        <Route path ='/' element={<Layout/>}>
          <Route
          index path="/login" element={!authUser ? <loginPage /> : <Navigate to={"/k"}/>} />
          <Route path="/signup" element={!authUser ? <signUppage /> : <Navigate to={"/"}/>} />
          <Route path="/problem/:id" element={authUser ? <ProblemPage /> : <Navigate to={"/login"}/>} />
          <Route element = {<AdminRoute/>}>
          <Route path="/add-problem" element={authUser ? <AddProblem /> : <Navigate to={"/"}/>} />
          <Route path="/" element={  authUser ? <HomePage /> : <Navigate to={"/login"}/>} ></Route>
        </Route>
      </Routes>
      
    </div>
  )
}
export default App;