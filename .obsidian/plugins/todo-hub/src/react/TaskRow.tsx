import { Menu } from "obsidian";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { MouseEvent } from "react";

import { PRIORITY_LABELS } from "../constants";
import type { Task } from "../types";
import { IconButton } from "./icons";

interface TaskRowProps {
  task: Task;
  onToggle: (task: Task) => void;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
}

interface RemainingTime {
  text: string;
  overdue: boolean;
}

interface TooltipPosition {
  top: number;
  left: number;
}

function getRemainingTime(dueDate: string): RemainingTime | null {
  const deadline = new Date(`${dueDate}T23:59:59`);

  if (Number.isNaN(deadline.getTime())) {
    return null;
  }

  const diff = deadline.getTime() - Date.now();
  const overdue = diff < 0;
  const totalMinutes = Math.max(0, Math.floor(Math.abs(diff) / 60000));
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const minutes = totalMinutes % 60;

  const parts: string[] = [];
  if (days > 0) {
    parts.push(`${days}д`);
  }
  if (hours > 0 || days > 0) {
    parts.push(`${hours}ч`);
  }
  parts.push(`${minutes}м`);

  return {
    text: `${overdue ? "Просрочено" : "Осталось"}: ${parts.join(" ")}`,
    overdue,
  };
}

export function TaskRow({ task, onToggle, onEdit, onDelete }: TaskRowProps) {
  const [tooltipVisible, setTooltipVisible] = useState(false);
  const [tooltipPosition, setTooltipPosition] =
    useState<TooltipPosition | null>(null);
  const [tooltipMaxWidth, setTooltipMaxWidth] = useState<number | null>(null);
  const tooltipTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const rowRef = useRef<HTMLDivElement>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);

  const hideTooltip = () => {
    setTooltipVisible(false);
    setTooltipPosition(null);
    setTooltipMaxWidth(null);
  };

  useEffect(() => {
    return () => {
      if (tooltipTimer.current) {
        clearTimeout(tooltipTimer.current);
      }
    };
  }, []);

  useLayoutEffect(() => {
    if (!tooltipVisible) {
      return;
    }

    const row = rowRef.current;
    const tooltip = tooltipRef.current;

    if (!row || !tooltip) {
      return;
    }

    const rowRect = row.getBoundingClientRect();
    const tooltipRect = tooltip.getBoundingClientRect();
    const padding = 8;
    const gap = 6;
    const maxLeft = Math.max(
      padding,
      window.innerWidth - tooltipRect.width - padding,
    );
    const left = Math.min(Math.max(padding, rowRect.left), maxLeft);
    let top = rowRect.bottom + gap;

    if (top + tooltipRect.height > window.innerHeight - padding) {
      top = rowRect.top - tooltipRect.height - gap;
    }

    if (top < padding) {
      top = rowRect.bottom + gap;
    }

    setTooltipPosition({ top, left });
  }, [tooltipVisible, task.description, tooltipMaxWidth]);

  useEffect(() => {
    if (!tooltipVisible) {
      return;
    }

    const handleViewportChange = () => {
      setTooltipVisible(false);
      setTooltipPosition(null);
      setTooltipMaxWidth(null);
    };

    window.addEventListener("scroll", handleViewportChange, true);
    window.addEventListener("resize", handleViewportChange);

    return () => {
      window.removeEventListener("scroll", handleViewportChange, true);
      window.removeEventListener("resize", handleViewportChange);
    };
  }, [tooltipVisible]);

  const clearTooltipTimer = () => {
    if (tooltipTimer.current) {
      clearTimeout(tooltipTimer.current);
      tooltipTimer.current = null;
    }
  };

  const handleMouseEnter = (event: MouseEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement;
    if (
      !task.description ||
      target.closest(".todo-hub-task-actions, .todo-hub-task-checkbox")
    ) {
      return;
    }

    clearTooltipTimer();
    tooltipTimer.current = setTimeout(() => {
      tooltipTimer.current = null;

      const row = rowRef.current;
      if (row) {
        const rowWidth = row.getBoundingClientRect().width;
        setTooltipMaxWidth(rowWidth > 0 ? rowWidth / 2 : null);
      }

      setTooltipVisible(true);
    }, 500);
  };

  const handleMouseLeave = () => {
    clearTooltipTimer();
    hideTooltip();
  };

  const handleControlMouseEnter = () => {
    clearTooltipTimer();
    hideTooltip();
  };

  const handleMenu = (event: MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    hideTooltip();

    const menu = new Menu();
    const menuElement = (menu as Menu & { dom?: HTMLElement }).dom;
    menuElement?.addClass("todo-hub-task-menu");

    menu.addItem((item) =>
      item
        .setTitle("Редактировать")
        .setIcon("pencil")
        .onClick(() => onEdit(task)),
    );
    menu.addItem((item) =>
      item
        .setTitle("Удалить")
        .setIcon("trash-2")
        .onClick(() => onDelete(task)),
    );
    menu.showAtMouseEvent(event.nativeEvent);
  };

  const remaining =
    task.dueDate && !task.completed
      ? getRemainingTime(task.dueDate)
      : null;

  return (
    <div
      ref={rowRef}
      className={`todo-hub-task ${task.completed ? "is-completed" : ""}`.trim()}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <input
        type="checkbox"
        className="todo-hub-task-checkbox"
        checked={task.completed}
        aria-label={
          task.completed ? "Отметить как невыполненную" : "Отметить выполненной"
        }
        onMouseEnter={handleControlMouseEnter}
        onChange={() => onToggle(task)}
      />

      <div className="todo-hub-task-body">
        <div
          className={`todo-hub-task-text ${task.completed ? "is-completed" : ""}`.trim()}
          onDoubleClick={() => {
            hideTooltip();
            onEdit(task);
          }}
        >
          {task.text}
        </div>

        {(remaining || task.priority) && (
          <div className="todo-hub-task-meta">
            {remaining && (
              <span
                className={`todo-hub-badge ${remaining.overdue ? "is-overdue" : ""}`.trim()}
              >
                {remaining.text}
              </span>
            )}
            {task.priority && (
              <span
                className={`todo-hub-badge todo-hub-priority-${task.priority}`}
              >
                {PRIORITY_LABELS[task.priority]}
              </span>
            )}
          </div>
        )}
      </div>

      <div
        className="todo-hub-task-actions"
        onMouseEnter={handleControlMouseEnter}
      >
        <IconButton
          icon="more-horizontal"
          label="Действия"
          onClick={handleMenu}
        />
      </div>

      {tooltipVisible &&
        task.description &&
        createPortal(
          <div
            ref={tooltipRef}
            className="todo-hub-task-tooltip"
            role="tooltip"
            style={{
              top: tooltipPosition?.top ?? 0,
              left: tooltipPosition?.left ?? 0,
              maxWidth: tooltipMaxWidth ?? undefined,
              visibility: tooltipPosition ? "visible" : "hidden",
            }}
          >
            {task.description}
          </div>,
          document.body,
        )}
    </div>
  );
}
