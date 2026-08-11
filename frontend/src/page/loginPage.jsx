import React from 'react'
import {useForm} from "react-hook-form"
import {zodResolver} from "@hookform/resolvers/zod"
import { Lock, Mail } from "lucide-react";

import AuthLayout from '../components/AuthLayout';
import FormField from '../components/FormField';
import { LoginSchema } from '../lib/authSchemas';
import { useAuthStore } from '../store/useAuthStore';

const LoginPage = () => {

  const {isLoggingIn , login} = useAuthStore()

  const {
    register ,
    handleSubmit,
    formState:{errors},
  } = useForm({
    resolver:zodResolver(LoginSchema)
  })

  const onSubmit = async (data)=>{
    try {
      await login(data)
      
    } catch (error) {
      console.error("Signup failed" , error)
    }
  }


  return (
    <AuthLayout
      title="Welcome Back"
      subtitle="Login to your account"
      submitLabel="Sign in"
      isSubmitting={isLoggingIn}
      onSubmit={handleSubmit(onSubmit)}
      footerText="Don't have an account?"
      footerLinkLabel="Sign up"
      footerLinkTo="/signup"
      patternTitle="Welcome back!"
      patternSubtitle="Sign in to continue your journey with us. Don't have an account? Create one now."
    >
      <FormField
        label="Email"
        icon={Mail}
        type="email"
        placeholder="you@example.com"
        error={errors.email}
        registration={register("email")}
      />
      <FormField
        label="Password"
        icon={Lock}
        type="password"
        placeholder="••••••••"
        error={errors.password}
        registration={register("password")}
      />
    </AuthLayout>
  )
}

export default LoginPage
