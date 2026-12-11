import { setIcon } from "obsidian";
import { useEffect, useRef } from "react";
import type { MouseEvent } from "react";

interface IconButtonProps {
  icon: string;
  label: string;
  onClick: (event: MouseEvent<HTMLButtonElement>) => void;
  className?: string;
}

export function IconButton({
  icon,
  label,
  onClick,
  className,
}: IconButtonProps) {
  const iconRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const element = iconRef.current;
    if (!element) {
      return;
    }

    element.replaceChildren();
    setIcon(element, icon);
  }, [icon]);

  return (
    <button
      type="button"
      className={`todo-hub-icon-button ${className ?? ""}`.trim()}
      aria-label={label}
      onClick={onClick}
    >
      <span ref={iconRef} />
    </button>
  );
}
