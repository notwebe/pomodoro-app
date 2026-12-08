import React, { useState } from 'react';
import { Check, Plus, Target, Trash2 } from 'lucide-react';
import { TaskItem } from '../types';

interface TaskPanelProps {
  tasks: TaskItem[];
  activeTaskId: string | null;
  onSelectActive: (id: string | null) => void;
  onAddTask: (title: string) => void;
  onToggleComplete: (id: string) => void;
  onDeleteTask: (id: string) => void;
  onClearCompleted: () => void;
}

export const TaskPanel: React.FC<TaskPanelProps> = ({
  tasks,
  activeTaskId,
  onSelectActive,
  onAddTask,
  onToggleComplete,
  onDeleteTask,
  onClearCompleted,
}) => {
  const [draft, setDraft] = useState('');
  const completedCount = tasks.filter((t) => t.completed).length;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    onAddTask(draft);
    setDraft('');
  };

  return (
    <div className="panel-body no-drag">
      <form className="task-form" onSubmit={handleSubmit}>
        <input
          type="text"
          className="task-input"
          placeholder="Add a focus task..."
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          maxLength={80}
        />
        <button
          type="submit"
          className="task-add-btn"
          disabled={!draft.trim()}
          title="Add task"
          aria-label="Add task"
        >
          <Plus size={15} />
        </button>
      </form>

      <div className="task-list">
        {tasks.length === 0 ? (
          <div className="task-empty">
            <Target size={20} className="task-empty-icon" />
            <p>No tasks yet</p>
            <span>Add a task above and click it to set your active focus.</span>
          </div>
        ) : (
          tasks.map((task) => {
            const isActive = task.id === activeTaskId;
            return (
              <div
                key={task.id}
                className={`task-row ${isActive ? 'is-active' : ''} ${
                  task.completed ? 'is-completed' : ''
                }`}
              >
                <button
                  type="button"
                  className={`task-check ${task.completed ? 'is-checked' : ''}`}
                  onClick={() => onToggleComplete(task.id)}
                  aria-label={task.completed ? 'Mark incomplete' : 'Mark complete'}
                >
                  {task.completed && <Check size={11} strokeWidth={3} />}
                </button>

                <button
                  type="button"
                  className="task-title-btn"
                  onClick={() => onSelectActive(isActive ? null : task.id)}
                  title={isActive ? 'Click to unset active focus' : 'Click to focus on this task'}
                >
                  <span className="task-title">{task.title}</span>
                  <span className="task-meta">
                    {isActive && <span className="task-active-badge">Active</span>}
                    {task.pomodorosDone > 0 && (
                      <span className="task-pomo-count">
                        {task.pomodorosDone} {task.pomodorosDone === 1 ? 'pomo' : 'pomos'}
                      </span>
                    )}
                  </span>
                </button>

                <button
                  type="button"
                  className="task-delete-btn"
                  onClick={() => onDeleteTask(task.id)}
                  title="Delete task"
                  aria-label="Delete task"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            );
          })
        )}
      </div>

      {completedCount > 0 && (
        <div className="task-footer">
          <span>
            {completedCount} completed
          </span>
          <button type="button" className="text-btn" onClick={onClearCompleted}>
            Clear completed
          </button>
        </div>
      )}
    </div>
  );
};
