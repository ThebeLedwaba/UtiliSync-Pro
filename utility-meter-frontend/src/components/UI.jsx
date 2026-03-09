import React from 'react';
import { cn } from './Layout';
export { cn };

export function Card({ className, children, ...props }) {
  return (
    <div 
      className={cn(
        "bg-[var(--glass-bg)] backdrop-blur-md border border-[var(--glass-border)] rounded-xl shadow-[var(--glass-shadow)] p-6 transition-all duration-300 hover:border-[rgba(255,255,255,0.12)]",
        className
      )} 
      {...props}
    >
      {children}
    </div>
  );
}

export function MetricWidget({ title, value, icon: Icon, trend, trendLabel, className }) {
  const isPositive = trend > 0;
  const isNeutral = trend === 0;

  return (
    <Card className={cn("flex flex-col gap-4", className)}>
      <div className="flex justify-between items-start">
        <p className="text-sm font-medium text-[var(--text-secondary)]">{title}</p>
        {Icon && (
          <div className="p-2 rounded-lg bg-[var(--bg-tertiary)] text-[var(--text-muted)] border border-[var(--glass-border)]">
            <Icon size={16} />
          </div>
        )}
      </div>
      
      <div>
        <h3 className="text-3xl font-bold tracking-tight text-[var(--text-primary)]">{value}</h3>
        {trend !== undefined && (
          <p className="text-xs mt-2 flex items-center gap-1.5 font-medium">
            <span 
              className={cn(
                isPositive ? "text-[var(--accent-success)]" : isNeutral ? "text-[var(--text-muted)]" : "text-[var(--accent-danger)]"
              )}
            >
              {isPositive ? '+' : ''}{trend}%
            </span>
            <span className="text-[var(--text-muted)]">{trendLabel}</span>
          </p>
        )}
      </div>
    </Card>
  );
}

export function Badge({ children, variant = 'default', className }) {
  const variants = {
    default: "bg-[var(--bg-tertiary)] text-[var(--text-secondary)] border-[var(--glass-border)]",
    success: "bg-[var(--accent-success-light)] text-[var(--accent-success)] border-[rgba(16,185,129,0.2)]",
    warning: "bg-[var(--accent-warning-light)] text-[var(--accent-warning)] border-[rgba(245,158,11,0.2)]",
    danger: "bg-[var(--accent-danger-light)] text-[var(--accent-danger)] border-[rgba(239,68,68,0.2)]",
    info: "bg-blue-500/10 text-blue-400 border-blue-500/20"
  };

  return (
    <span className={cn(
      "px-2.5 py-1 text-xs font-semibold tracking-wide rounded-full border",
      variants[variant],
      className
    )}>
      {children}
    </span>
  );
}
