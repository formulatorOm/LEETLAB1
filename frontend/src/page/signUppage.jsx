import React from 'react'
import {useForm} from "react-hook-form"
import {zodResolver} from "@hookform/resolvers/zod"
import { Code, Lock, Mail } from "lucide-react";

import AuthLayout from '../components/AuthLayout';
import FormField from '../components/FormField';
import { SignUpSchema } from '../lib/authSchemas';
import { useAuthStore } from "../store/useAuthStore";

const SignUpPage = () => {

  const {signup , isSigninUp} = useAuthStore()

  const {
    register,
    handleSubmit,
    formState:{errors},
  } = useForm({
    resolver:zodResolver(SignUpSchema)
  })

  const onSubmit = async (data)=>{
   try {
    await signup(data)
    console.log("signup data" , data)
   } catch (error) {
     console.error("SignUp failed:", error);
   }
  }


  return (
    <AuthLayout
      title="Welcome "
      subtitle="Sign Up to your account"
      submitLabel="Sign in"
      isSubmitting={isSigninUp}
      onSubmit={handleSubmit(onSubmit)}
      footerText="Already have an account?"
      footerLinkLabel="Sign in"
      footerLinkTo="/login"
      patternTitle="Welcome to our platform!"
      patternSubtitle="Sign up to access our platform and start using our services."
    >
      <FormField
        label="Name"
        icon={Code}
        placeholder="John Doe"
        error={errors.name}
        registration={register("name")}
      />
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

export default SignUpPage
