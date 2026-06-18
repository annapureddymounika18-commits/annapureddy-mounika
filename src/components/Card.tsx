import React from "react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  variant?: "glass" | "solid" | "outline";
  padding?: "none" | "sm" | "md" | "lg";
}

export const Card = ({ children, className, variant = "glass", padding = "md", ...props }: CardProps) => {
  const paddings = {
    none: "p-0",
    sm: "p-4",
    md: "p-6",
    lg: "p-8",
  };

  const variants = {
    glass: "bg-white/[0.03] border border-white/10 backdrop-blur-[10px]",
    solid: "bg-[#09090b] border border-white/10 shadow-xl",
    outline: "border border-white/10 hover:border-cyan-500/30 transition-all duration-300",
  };

  return (
    <div 
      className={cn("rounded-2xl overflow-hidden", variants[variant], paddings[padding], className)} 
      {...props}
    >
      {children}
    </div>
  );
};
