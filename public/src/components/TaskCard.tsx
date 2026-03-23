import React, { useState } from 'react';
import type { AppTask } from '../lib/store';
import { Clock, CheckCircle, AlertCircle, Trash2 } from 'lucide-react';
import { cn } from '../lib/utils';

interface TaskCardProps {
  task: AppTask;
  onSubmitProof?: (proof: string | File, proofType: 'text' | 'image') => void;
  onApprove?: (points: number) => void;
  onReject?: () => void;
  onDelete?: () => void;
  assigneeName?: string;
  isAssignee?: boolean;
  isCaptain?: boolean;
  isUploadingFile?: boolean;
}

export const TaskCard: React.FC<TaskCardProps> = ({
  task,
  assigneeName,
  onSubmitProof,
  onApprove,
  onReject,
  onDelete,
  isAssignee,
  isCaptain,
  isUploadingFile
}) => {
  const [proofInput, setProofInput] = useState('');
  const [pointsInput, setPointsInput] = useState(task.pointsValue);

  const isCompleted = task.status === 'COMPLETED';
  const isAwaiting = task.status === 'AWAITING_REVIEW';
  const isPending = task.status === 'PENDING';

  return (
    <div className="sh-card" style={{ padding: '1.25rem', marginBottom: '1rem' }}>

      <div className="sh-flex-between sh-items-start" style={{ marginBottom: '0.75rem', gap: '1rem' }}>
        <div className="sh-flex sh-items-start sh-gap-2" style={{ flex: 1, minWidth: 0 }}>
          <div style={{ marginTop: '0.125rem', flexShrink: 0 }}>
            {isCompleted ? (
              <CheckCircle size={18} style={{ color: 'var(--success)' }} />
            ) : isAwaiting ? (
              <AlertCircle size={18} style={{ color: 'var(--primary)' }} />
            ) : (
              <Clock size={18} style={{ color: '#d97706' }} />
            )}
          </div>
          <h4 className="sh-card-title" style={{ margin: 0, wordBreak: 'break-word' }}>{task.title}</h4>
        </div>

        <div className="sh-flex sh-items-center sh-gap-3" style={{ flexShrink: 0 }}>
          <span className={cn(
            "sh-badge",
            isCompleted ? "sh-badge-success" :
            isAwaiting ? "sh-badge-secondary" :
            "sh-badge-pending"
          )}>
            {task.status.replace('_', ' ')}
          </span>
          {onDelete && (
            <button 
              onClick={onDelete} 
              className="sh-button sh-button-ghost" 
              style={{ color: 'var(--destructive)', padding: '0.25rem', height: 'auto' }}
              title="Delete Task"
            >
              <Trash2 size={18} />
            </button>
          )}
        </div>
      </div>

      <p className="sh-card-description" style={{ marginBottom: '1rem', wordBreak: 'break-word', whiteSpace: 'pre-wrap' }}>
        {task.description}
      </p>

      {/* ✅ SHOW PROOF */}
      {task.proof && (
        <div style={{
          marginBottom: '1rem',
          padding: '0.75rem',
          backgroundColor: 'rgba(0,0,0,0.03)',
          borderRadius: 'var(--radius)'
        }}>
          <p style={{ fontSize: '0.875rem', fontWeight: 600 }}>Submitted Proof:</p>

          {task.proofType === 'image' ? (
            <img
              src={task.proof}
              alt="proof"
              style={{ width: '100%', borderRadius: '8px', marginTop: '8px' }}
            />
          ) : (
            <p style={{ wordBreak: 'break-word', whiteSpace: 'pre-wrap', margin: '0.5rem 0 0 0' }}>{task.proof}</p>
          )}
        </div>
      )}

      {/* 👤 ASSIGNEE */}
      {assigneeName && (
        <div style={{
          display: 'flex',
          gap: '8px',
          marginBottom: '10px'
        }}>
          <div style={{
            width: 24,
            height: 24,
            borderRadius: '50%',
            background: '#999',
            color: 'white',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}>
            {assigneeName[0]}
          </div>
          <span>{assigneeName}</span>
        </div>
      )}

      {/* 🔽 ACTION AREA */}
      <div style={{ marginTop: '1rem' }}>

        {/* 👤 MEMBER SIDE */}
        {isAssignee && isPending && (
          <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>

            {/* TEXT INPUT */}
            <input
              className="sh-input"
              type="text"
              placeholder="Enter proof text..."
              value={proofInput}
              onChange={(e) => setProofInput(e.target.value)}
              disabled={isUploadingFile}
            />

            {/* 📷 IMAGE UPLOAD */}
            <div style={{ position: 'relative' }}>
              <input
                type="file"
                accept="image/*"
                title="Upload Image"
                style={{
                  position: 'absolute',
                  opacity: 0,
                  width: '100%',
                  height: '100%',
                  top: 0,
                  left: 0,
                  cursor: 'pointer',
                  zIndex: 10
                }}
                disabled={isUploadingFile}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  console.log("Selected file:", file); // ✅ DEBUG

                  if (file && onSubmitProof) {
                    onSubmitProof(file, 'image'); // ✅ FIXED
                  }
                }}
              />

              <button 
                className="sh-button sh-button-secondary"
                disabled={isUploadingFile}
                style={{ padding: '0 0.5rem' }}
              >
                {isUploadingFile ? 'Uploading...' : '📷'}
              </button>
            </div>

            {/* TEXT SUBMIT */}
            <button
              className="sh-button sh-button-primary"
              onClick={() => {
                if (onSubmitProof && proofInput) {
                  onSubmitProof(proofInput, 'text');
                }
              }}
              disabled={!proofInput || isUploadingFile}
            >
              Submit
            </button>

          </div>
        )}

        {/* 👨‍✈️ CAPTAIN SIDE */}
        {isCaptain && isAwaiting && (
          <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
            <div style={{ position: 'relative', width: '80px' }}>
              <input
                className="sh-input"
                type="number"
                value={pointsInput}
                onChange={(e) => setPointsInput(Number(e.target.value))}
                min="0"
                style={{ paddingRight: '1rem' }}
              />
              <span style={{ position: 'absolute', right: '8px', top: '50%', transform: 'translateY(-50%)', fontSize: '0.75rem', color: 'var(--muted-foreground)' }}>pts</span>
            </div>

            <button 
              className="sh-button sh-button-destructive"
              onClick={() => onReject && onReject()}
              style={{ flex: 1 }}
            >
              Reject
            </button>

            <button 
              className="sh-button sh-button-success"
              onClick={() => onApprove && onApprove(pointsInput)}
              style={{ flex: 1 }}
            >
              Approve
            </button>
          </div>
        )}

      </div>
    </div>
  );
};