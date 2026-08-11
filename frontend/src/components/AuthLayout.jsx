import { Code, Loader2 } from "lucide-react";
import { Link } from "react-router-dom";
import AuthImagePattern from "./AuthImagePattern";

// Shared shell for the login and sign up pages: logo header, form, footer link
// and the illustration on the right.
const AuthLayout = ({
  title,
  subtitle,
  submitLabel,
  isSubmitting,
  onSubmit,
  footerText,
  footerLinkLabel,
  footerLinkTo,
  patternTitle,
  patternSubtitle,
  children,
}) => (
  <div className="h-screen grid lg:grid-cols-2">
    <div className="flex flex-col justify-center items-center p-6 sm:p-12">
      <div className="w-full max-w-md space-y-8">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="flex flex-col items-center gap-2 group">
            <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center group-hover:bg-primary/20 transition-colors">
              <Code className="w-6 h-6 text-primary" />
            </div>
            <h1 className="text-2xl font-bold mt-2">{title}</h1>
            <p className="text-base-content/60">{subtitle}</p>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={onSubmit} className="space-y-6">
          {children}

          <button
            type="submit"
            className="btn btn-primary w-full"
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" />
                Loading...
              </>
            ) : (
              submitLabel
            )}
          </button>
        </form>

        {/* Footer */}
        <div className="text-center">
          <p className="text-base-content/60">
            {footerText}{" "}
            <Link to={footerLinkTo} className="link link-primary">
              {footerLinkLabel}
            </Link>
          </p>
        </div>
      </div>
    </div>

    {/* Right Side - Image/Pattern */}
    <AuthImagePattern title={patternTitle} subtitle={patternSubtitle} />
  </div>
);

export default AuthLayout;
