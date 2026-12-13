import React from 'react';
import { InputStatus } from '../types/termgrid';

interface StatusBadgeProps {
  status: InputStatus | 'Compiled' | 'Latest' | 'Draft' | 'Bundle' | 'Theory' | 'Practical' | 'Skipped';
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status }) => {
  let colorClass = 'bg-surface-container text-on-surface';

  switch (status) {
    case 'Ready':
    case 'Compiled':
    case 'Latest':
    case 'Practical':
      colorClass = 'bg-secondary-container text-on-secondary-container';
      break;
    case 'Needs Review':
    case 'Draft':
    case 'Skipped':
      colorClass = 'bg-surface-variant text-on-surface-variant';
      break;
    case 'Missing':
      colorClass = 'bg-error-container text-on-error-container';
      break;
    case 'Bundle':
    case 'Theory':
    default:
      colorClass = 'bg-surface-container text-on-surface';
      break;
  }

  return (
    <span
      role="status"
      className={`inline-flex items-center rounded-md px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap shrink-0 ${colorClass}`}
    >
      {status}
    </span>
  );
};
