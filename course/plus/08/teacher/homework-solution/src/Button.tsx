import type { ReactNode } from "react";

type ButtonProps = {
  children: ReactNode;
  variant?: "main" | "quiet";
  disabled?: boolean;
  onClick?: () => void;
};

const looks = {
  main: "bg-arena text-white hover:bg-indigo-800",
  quiet: "bg-slate-200 text-slate-900 hover:bg-slate-300",
};

export default function Button({ children, variant = "main", disabled, onClick }: ButtonProps) {
  return (
    <button
      disabled={disabled}
      onClick={onClick}
      className={`rounded-xl px-4 py-2 font-bold focus-visible:outline-4 disabled:opacity-50 ${looks[variant]}`}
    >
      {children}
    </button>
  );
}
