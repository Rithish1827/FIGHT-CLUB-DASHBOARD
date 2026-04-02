import React, { useEffect, useState } from 'react';
import { getTasksForUser, submitTaskForReview, uploadProofImage, addTask } from '../lib/store';
import type { AppTask } from '../lib/store';
import { TaskCard } from '../components/TaskCard';
import { useAuth } from '../components/AuthProvider';
import { PlusCircle, Target } from 'lucide-react';
import toast from 'react-hot-toast';

export const MemberActiveTasks: React.FC = () => {
  const { user: currentUser, loading } = useAuth();

  const [tasks, setTasks] = useState<AppTask[]>([]);
  const [dataLoading, setDataLoading] = useState(true);
  const [uploadingFileId, setUploadingFileId] = useState<string | null>(null);

  // New task creation state
  const [isCreatingTask, setIsCreatingTask] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskDescription, setNewTaskDescription] = useState('');
  const [newTaskPoints, setNewTaskPoints] = useState(10);
  const [newTaskProofType, setNewTaskProofType] = useState<'text' | 'image'>('text');
  const [newTaskProofText, setNewTaskProofText] = useState('');
  const [newTaskProofFile, setNewTaskProofFile] = useState<File | null>(null);

  useEffect(() => {
    if (currentUser) {
      loadTasks(currentUser.id);
    }
  }, [currentUser]);

  const loadTasks = async (userId: string) => {
    try {
      setDataLoading(true);
      const userTasks = await getTasksForUser(userId);
      setTasks(userTasks);
    } catch (error) {
      console.error('Failed to load tasks', error);
    } finally {
      setDataLoading(false);
    }
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !newTaskTitle || !newTaskDescription) return;

    try {
      setDataLoading(true);

      let finalProofData = '';
      if (newTaskProofType === 'image' && newTaskProofFile) {
        finalProofData = await uploadProofImage(newTaskProofFile);
      } else if (newTaskProofType === 'text') {
        finalProofData = newTaskProofText;
      }

      const payload: any = {
        title: newTaskTitle,
        description: newTaskDescription,
        assignedTo: currentUser.id,
        pointsValue: Number(newTaskPoints),
        assignedBy: currentUser.id
      };

      if (finalProofData) {
        payload.status = 'AWAITING_REVIEW';
        payload.proof = finalProofData;
        payload.proofType = newTaskProofType;
      }

      await addTask(payload);
      
      setIsCreatingTask(false);
      setNewTaskTitle('');
      setNewTaskDescription('');
      setNewTaskPoints(10);
      setNewTaskProofFile(null);
      setNewTaskProofText('');
      setNewTaskProofType('text');
      
      await loadTasks(currentUser.id);
      toast.success('Custom activity logged and notification sent.');
    } catch (err) {
      console.error('Failed to create task', err);
      toast.error('Failed to log custom activity.');
    } finally {
      setDataLoading(false);
    }
  };

  const handleSubmitProof = async (
    taskId: string,
    proof: string | File,
    type: 'text' | 'image'
  ) => {
    if (!currentUser) return;

    try {
      if (type === 'image') {
        const file = proof as File;

        console.log('Uploading file:', file);

        setUploadingFileId(taskId);

        const downloadUrl = await uploadProofImage(file);

        console.log('Uploaded Image URL:', downloadUrl);

        await submitTaskForReview(taskId, downloadUrl, 'image');
      } else {
        await submitTaskForReview(taskId, proof as string, 'text');
      }

      await loadTasks(currentUser.id);
      toast.success('Proof submitted successfully.');
    } catch (err) {
      console.error('Upload failed:', err);
      toast.error('Upload failed. Check console.');
    } finally {
      setUploadingFileId(null);
    }
  };

  if (loading || !currentUser) {
    return <div style={{ padding: '2rem' }}>Loading Auth...</div>;
  }

  if (dataLoading) {
    return <div style={{ padding: '2rem' }}>Loading Tasks...</div>;
  }

  const activeTasks = tasks
    .filter((t) => t.status === 'PENDING' || t.status === 'AWAITING_REVIEW')
    .sort((a, b) => b.createdAt - a.createdAt);

  return (
    <div style={{ padding: '2rem', maxWidth: '800px', margin: '0 auto' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem' }}>
        <h1 style={{ fontSize: '1.875rem', margin: 0 }}>Active Assignments</h1>
        <button 
          onClick={() => setIsCreatingTask(!isCreatingTask)}
          className="sh-button sh-button-primary"
          style={{ flexShrink: 0 }}
        >
          <PlusCircle size={18} style={{ marginRight: '0.5rem' }} />
          Log Custom Activity
        </button>
      </div>

      {isCreatingTask && (
        <div className="sh-card sh-mb-6" style={{ border: '2px solid var(--primary)', padding: '1.5rem' }}>
          <h3 className="sh-card-title sh-mb-4" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Target size={20} style={{ color: 'var(--primary)' }} />
            Create Self-Assigned Task
          </h3>
          <form onSubmit={handleCreateTask}>
            <div className="sh-mb-4">
              <label className="sh-label">Task Title</label>
              <input className="sh-input" value={newTaskTitle} onChange={e => setNewTaskTitle(e.target.value)} required placeholder="e.g., Read technical documentation" />
            </div>
            <div className="sh-mb-4">
              <label className="sh-label">Description / Work Done</label>
              <textarea className="sh-textarea" value={newTaskDescription} onChange={e => setNewTaskDescription(e.target.value)} required placeholder="Describe what you did..." />
            </div>
            <div className="sh-mb-4" style={{ maxWidth: '150px' }}>
              <label className="sh-label">Suggested Points</label>
              <input type="number" className="sh-input" value={newTaskPoints} onChange={e => setNewTaskPoints(Number(e.target.value))} required min={1} />
            </div>

            <div className="sh-mb-6" style={{ padding: '1rem', backgroundColor: 'rgba(0,0,0,0.03)', borderRadius: 'var(--radius)' }}>
              <h4 style={{ fontSize: '0.875rem', fontWeight: 600, marginBottom: '0.5rem' }}>Provide Proof to Auto-Submit (Optional)</h4>
              
              <div className="sh-flex sh-gap-4 sh-mb-3">
                <label className="sh-flex sh-items-center sh-gap-2">
                  <input type="radio" checked={newTaskProofType === 'text'} onChange={() => setNewTaskProofType('text')} />
                  Text Description
                </label>
                <label className="sh-flex sh-items-center sh-gap-2">
                  <input type="radio" checked={newTaskProofType === 'image'} onChange={() => setNewTaskProofType('image')} />
                  Image Upload
                </label>
              </div>

              {newTaskProofType === 'image' ? (
                <input 
                  type="file" 
                  accept="image/*" 
                  className="sh-input"
                  onChange={e => setNewTaskProofFile(e.target.files?.[0] || null)} 
                />
              ) : (
                <textarea 
                  className="sh-textarea" 
                  placeholder="URL link or details..." 
                  value={newTaskProofText} 
                  onChange={e => setNewTaskProofText(e.target.value)} 
                />
              )}
            </div>

            <div className="sh-flex sh-gap-4">
              <button type="submit" className="sh-button sh-button-primary">Save & {newTaskProofFile || newTaskProofText ? 'Submit for Review' : 'Create Task'}</button>
              <button type="button" className="sh-button sh-button-ghost" onClick={() => setIsCreatingTask(false)}>Cancel</button>
            </div>
          </form>
        </div>
      )}

      {activeTasks.length === 0 ? (
        <p>No active tasks</p>
      ) : (
        activeTasks.map((task) => (
          <TaskCard
            key={task.id}
            task={task}
            isAssignee={true}
            onSubmitProof={(proof, type) => handleSubmitProof(task.id, proof, type)}
            isUploadingFile={uploadingFileId === task.id}
          />
        ))
      )}
    </div>
  );
};