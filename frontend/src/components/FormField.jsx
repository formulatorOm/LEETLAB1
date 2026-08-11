import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

// Labelled input with a leading icon, optional password visibility toggle and
// the react-hook-form error message.
const FormField = ({
  label,
  icon,
  type = "text",
  placeholder,
  error,
  registration,
}) => {
  const [showPassword, setShowPassword] = useState(false);
  const isPassword = type === "password";
  const Icon = icon;

  return (
    <div className="form-control">
      <label className="label">
        <span className="label-text font-medium">{label}</span>
      </label>
      <div className="relative">
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
          <Icon className="h-5 w-5 text-base-content/40" />
        </div>
        <input
          type={isPassword && showPassword ? "text" : type}
          {...registration}
          className={`input input-bordered w-full pl-10 ${
            error ? "input-error" : ""
          }`}
          placeholder={placeholder}
        />
        {isPassword && (
          <button
            type="button"
            className="absolute inset-y-0 right-0 pr-3 flex items-center"
            onClick={() => setShowPassword((visible) => !visible)}
          >
            {showPassword ? (
              <EyeOff className="h-5 w-5 text-base-content/40" />
            ) : (
              <Eye className="h-5 w-5 text-base-content/40" />
            )}
          </button>
        )}
      </div>
      {error && <p className="text-red-500 text-sm mt-1">{error.message}</p>}
    </div>
  );
};

export default FormField;
