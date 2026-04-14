import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useAuth } from '../components/AuthProvider';
import { subscribeToChat, sendChatMessage, editChatMessage, deleteChatMessage, uploadProofImage, getAvailableRoomsForUser, forwardMessages } from '../lib/store';
import type { ChatMessage } from '../lib/store';
import { Send, MessageSquare, Edit2, Reply, X, Trash2, Image as ImageIcon, CheckSquare, Maximize2, Minimize2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { cn } from '../lib/utils';

export const Chat: React.FC<{ roomId?: string; roomName?: string; description?: string }> = ({ 
  roomId = 'global', 
  roomName = 'Team Discord', 
  description = 'Global communications channel for all active personnel.' 
}) => {
  const { user: currentUser } = useAuth();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
  const [replyingTo, setReplyingTo] = useState<ChatMessage | null>(null);
  const [hoveredMsgId, setHoveredMsgId] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Bulk Actions State
  const [selectedMessageIds, setSelectedMessageIds] = useState<Set<string>>(new Set());
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [showForwardModal, setShowForwardModal] = useState(false);
  const [availableRooms, setAvailableRooms] = useState<{id: string, name: string}[]>([]);
  const [forwardTargetRoom, setForwardTargetRoom] = useState<string>('');
  const [isProcessingBatch, setIsProcessingBatch] = useState(false);
  const [enlargedImage, setEnlargedImage] = useState<string | null>(null);
  const [isMaximized, setIsMaximized] = useState(false);

  useEffect(() => {
    const unsubscribe = subscribeToChat(roomId, (newMessages) => {
      setMessages(newMessages);
    });
    return () => unsubscribe();
  }, [roomId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    if (!currentUser || messages.length === 0) return;
    const latestMsgTime = Math.max(...messages.map(m => m.createdAt));
    const readTime = Math.max(Date.now(), latestMsgTime + 1);
    const key = roomId === 'global' ? `read_global_${currentUser.id}` : `read_project_${roomId}_${currentUser.id}`;
    localStorage.setItem(key, readTime.toString());
  }, [messages, currentUser, roomId]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if ((!inputText.trim() && !imageFile) || !currentUser) return;
    
    setIsUploading(true);
    let encodedImage: string | undefined = undefined;
    
    try {
      if (imageFile) {
        encodedImage = await uploadProofImage(imageFile);
      }

      if (editingMessageId) {
        await editChatMessage(editingMessageId, inputText.trim());
        setMessages(prev => prev.map(m => m.id === editingMessageId ? { ...m, text: inputText.trim(), editedAt: Date.now() } : m));
        setEditingMessageId(null);
      } else {
        const optimisticMsg: ChatMessage = {
          id: `temp-${Date.now()}`,
          text: inputText.trim(),
          userId: currentUser.id,
          userName: currentUser.name,
          userRole: currentUser.role,
          roomId,
          createdAt: Date.now(),
          image: encodedImage,
          replyToId: replyingTo?.id,
          replyToUserName: replyingTo?.userName,
          replyToText: replyingTo?.text
        };
        
        await sendChatMessage(
          inputText.trim(), 
          currentUser.id, 
          currentUser.name, 
          currentUser.role,
          roomId,
          replyingTo ? { id: replyingTo.id!, userName: replyingTo.userName, text: replyingTo.text } : undefined,
          encodedImage
        );
        
        // Optimistically add to UI immediately
        setMessages(prev => [...prev, optimisticMsg]);
        setReplyingTo(null);
        setImageFile(null);
      }
      setInputText('');
    } catch (err) {
      console.error('Failed to send message:', err);
    } finally {
      setIsUploading(false);
      // Reset file input value manually
      const fileInput = document.getElementById('chat-image-upload') as HTMLInputElement;
      if (fileInput) fileInput.value = '';
      setTimeout(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    }
  };

  const handleEditClick = (msg: ChatMessage) => {
    setEditingMessageId(msg.id!);
    setInputText(msg.text);
    setReplyingTo(null);
  };

  const handleReplyClick = (msg: ChatMessage) => {
    setReplyingTo(msg);
    setEditingMessageId(null);
  };

  const handleDeleteClick = async (msgId: string) => {
    if (window.confirm("Are you sure you want to delete this message?")) {
      try {
        await deleteChatMessage(msgId);
      } catch (err) {
        console.error("Failed to delete message", err);
      }
    }
  };

  const handleBulkDelete = async () => {
    if (!currentUser) return;
    const selectedMsgDocs = messages.filter(m => selectedMessageIds.has(m.id!));
    const canDeleteAll = selectedMsgDocs.every(msg => msg.userId === currentUser.id) || currentUser.role === 'CAPTAIN';
    
    if (!canDeleteAll) {
      toast.error("You don't have permission to delete the selected messages.");
      return;
    }

    if (window.confirm(`Are you sure you want to delete ${selectedMsgDocs.length} messages?`)) {
      setIsProcessingBatch(true);
      try {
        for (const doc of selectedMsgDocs) {
          await deleteChatMessage(doc.id!);
        }
        setSelectedMessageIds(new Set());
        setIsSelectionMode(false);
      } catch (err) {
        console.error("Failed to delete messages", err);
      } finally {
        setIsProcessingBatch(false);
      }
    }
  };

  const handleBulkForward = async () => {
    if (!currentUser) return;
    setIsProcessingBatch(true);
    try {
      const rooms = await getAvailableRoomsForUser(currentUser);
      setAvailableRooms(rooms);
      setForwardTargetRoom('');
      setShowForwardModal(true);
    } catch (err) {
      console.error("Failed to fetch rooms", err);
    } finally {
      setIsProcessingBatch(false);
    }
  };

  const confirmForward = async () => {
    if (!currentUser || !forwardTargetRoom) return;
    setIsProcessingBatch(true);
    try {
      await forwardMessages(Array.from(selectedMessageIds), forwardTargetRoom, currentUser);
      setShowForwardModal(false);
      setSelectedMessageIds(new Set());
      setIsSelectionMode(false);
    } catch (err) {
      console.error("Failed to forward messages", err);
    } finally {
      setIsProcessingBatch(false);
    }
  };

  if (!currentUser) return <div style={{ padding: '2rem' }}>Loading Auth...</div>;

  const containerStyle: React.CSSProperties = isMaximized 
    ? { position: 'fixed', inset: 0, zIndex: 9999, backgroundColor: 'var(--background)', display: 'flex', flexDirection: 'column', padding: '1rem', width: '100%', height: '100%', boxSizing: 'border-box' }
    : { display: 'flex', flexDirection: 'column', flex: 1, height: '100%', minHeight: 0, padding: '1rem', margin: '0 0', width: '100%' };

  const chatContent = (
    <div style={containerStyle}>
      <div className="sh-mb-4 sh-flex-between sh-items-center" style={{ gap: '1rem' }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <h1 style={{ fontSize: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem', margin: 0 }}>
            <MessageSquare style={{ color: 'var(--primary)', flexShrink: 0 }} size={20} />
            <span style={{ display: '-webkit-box', WebkitLineClamp: 1, WebkitBoxOrient: 'vertical', overflow: 'hidden', wordBreak: 'break-all' }}>{roomName}</span>
          </h1>
          {description && <p className="sh-card-description" style={{ fontSize: '0.875rem', marginTop: '0.25rem', display: '-webkit-box', WebkitLineClamp: 1, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{description}</p>}
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          {currentUser?.role === 'CAPTAIN' && (
            <button 
              onClick={() => {
                setIsSelectionMode(!isSelectionMode);
                setSelectedMessageIds(new Set());
              }}
              className={`sh-button ${isSelectionMode ? 'sh-button-primary' : 'sh-button-outline'}`}
              style={{ height: 'auto', padding: '0.5rem 1rem' }}
            >
              <CheckSquare size={16} style={{ marginRight: '0.5rem' }} />
              {isSelectionMode ? 'Cancel Selection' : 'Select'}
            </button>
          )}
          <button 
            onClick={() => setIsMaximized(!isMaximized)}
            className="sh-button sh-button-ghost"
            style={{ padding: '0.5rem', height: 'auto' }}
            title={isMaximized ? "Minimize Chat" : "Maximize Chat"}
          >
            {isMaximized ? <Minimize2 size={20} /> : <Maximize2 size={20} />}
          </button>
        </div>
      </div>

      <div className="sh-card" style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', padding: 0 }}>
        {/* Messages List */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem', backgroundColor: 'var(--background)' }}>
          {messages.length === 0 ? (
            <div style={{ textAlign: 'center', color: 'var(--muted-foreground)', marginTop: '2rem' }}>
              <MessageSquare size={48} style={{ opacity: 0.2, margin: '0 auto 1rem' }} />
              <p>No messages yet. Be the first to speak!</p>
            </div>
          ) : (
            messages.map((msg, index) => {
              const isMe = msg.userId === currentUser.id;
              const isCaptain = msg.userRole === 'CAPTAIN';
              const canEdit = isMe && (Date.now() - msg.createdAt < 15 * 60 * 1000);
              const canDelete = isMe || currentUser.role === 'CAPTAIN';

              const messageDate = new Date(msg.createdAt);
              let showDateSeparator = false;
              if (index === 0) {
                showDateSeparator = true;
              } else {
                const prevDate = new Date(messages[index - 1].createdAt);
                if (messageDate.toDateString() !== prevDate.toDateString()) {
                  showDateSeparator = true;
                }
              }

              let dateSeparatorLabel = "";
              if (showDateSeparator) {
                const today = new Date();
                const yesterday = new Date(today);
                yesterday.setDate(today.getDate() - 1);
                
                if (messageDate.toDateString() === today.toDateString()) {
                  dateSeparatorLabel = "Today";
                } else if (messageDate.toDateString() === yesterday.toDateString()) {
                  dateSeparatorLabel = "Yesterday";
                } else {
                  dateSeparatorLabel = messageDate.toLocaleDateString(undefined, {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric'
                  });
                }
              }

              return (
                <React.Fragment key={msg.id}>
                  {showDateSeparator && (
                    <div style={{ display: 'flex', justifyContent: 'center', margin: '1rem 0' }}>
                      <div style={{ backgroundColor: 'var(--card)', padding: '0.25rem 0.75rem', borderRadius: '1rem', fontSize: '0.75rem', fontWeight: 600, color: 'var(--muted-foreground)', border: '1px solid var(--border)', boxShadow: '0 1px 2px rgba(0,0,0,0.05)' }}>
                        {dateSeparatorLabel}
                      </div>
                    </div>
                  )}
                  <div 
                    onMouseEnter={() => setHoveredMsgId(msg.id!)}
                  onMouseLeave={() => setHoveredMsgId(null)}
                  onClick={() => {
                    if (isSelectionMode && msg.id) {
                      const newSet = new Set(selectedMessageIds);
                      if (newSet.has(msg.id)) newSet.delete(msg.id);
                      else newSet.add(msg.id);
                      setSelectedMessageIds(newSet);
                    }
                  }}
                  style={{ 
                    display: 'flex', 
                    flexDirection: 'column', 
                    alignItems: isMe ? 'flex-end' : 'flex-start',
                    width: '100%',
                    position: 'relative',
                    cursor: isSelectionMode ? 'pointer' : 'default',
                    opacity: isSelectionMode && msg.id && !selectedMessageIds.has(msg.id) ? 0.7 : 1,
                    transition: 'opacity 0.2s'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem', pointerEvents: isSelectionMode ? 'none' : 'auto' }}>
                    {!isMe && (
                      <span style={{ fontSize: '0.875rem', fontWeight: 600, color: isCaptain ? 'var(--primary)' : 'var(--foreground)' }}>
                        {msg.userName}
                      </span>
                    )}
                    {isCaptain && !isMe && (
                      <span className="sh-badge" style={{ backgroundColor: 'rgba(37,99,235,0.1)', color: 'var(--primary)', padding: '0.125rem 0.5rem', fontSize: '0.65rem' }}>
                        CAPTAIN
                      </span>
                    )}
                    <span style={{ fontSize: '0.65rem', color: 'var(--muted-foreground)' }}>
                      {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      {msg.editedAt && ' (edited)'}
                    </span>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexDirection: isMe ? 'row-reverse' : 'row', maxWidth: '85%', pointerEvents: isSelectionMode ? 'none' : 'auto' }}>
                    {isSelectionMode && (
                      <input 
                        type="checkbox" 
                        checked={msg.id ? selectedMessageIds.has(msg.id) : false}
                        readOnly
                        style={{ width: '1.125rem', height: '1.125rem', accentColor: 'var(--primary)' }}
                      />
                    )}
                    <div style={{ position: 'relative' }}>
                      {msg.replyToText && (
                        <div style={{
                          backgroundColor: 'rgba(0,0,0,0.05)',
                          padding: '0.5rem 0.75rem',
                          borderRadius: '0.5rem',
                          marginBottom: '0.25rem',
                          fontSize: '0.75rem',
                          color: 'var(--muted-foreground)',
                          borderLeft: `3px solid ${isMe ? 'var(--primary)' : 'var(--muted)'}`,
                          opacity: 0.8
                        }}>
                          <div style={{ fontWeight: 600, marginBottom: '0.125rem' }}>{msg.replyToUserName}</div>
                          <div style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '200px' }}>
                            {msg.replyToText}
                          </div>
                        </div>
                      )}
                      <div 
                        className={cn(
                          "sh-card", 
                          isMe ? "" : "sh-card-secondary"
                        )}
                        style={{ 
                          padding: '0.75rem 1rem', 
                          borderRadius: '1rem', 
                          borderBottomRightRadius: isMe ? 0 : '1rem',
                          borderBottomLeftRadius: !isMe ? 0 : '1rem',
                          backgroundColor: isMe ? 'var(--primary)' : (isCaptain ? 'rgba(37,99,235,0.08)' : 'var(--card)'),
                          color: isMe ? 'white' : 'var(--foreground)',
                          border: isCaptain && !isMe ? '1px solid rgba(37,99,235,0.3)' : (isMe ? 'none' : '1px solid var(--border)'),
                          boxShadow: isCaptain && !isMe ? '0 0 10px rgba(37,99,235,0.1)' : 'none'
                        }}
                      >
                        {msg.image && (
                          <img 
                            src={msg.image} 
                            alt="attachment"
                            onClick={() => setEnlargedImage(msg.image!)}
                            style={{ 
                              maxWidth: '100%', 
                              borderRadius: '0.5rem', 
                              marginBottom: msg.text ? '0.5rem' : 0,
                              maxHeight: '300px',
                              objectFit: 'contain',
                              backgroundColor: 'rgba(0,0,0,0.05)',
                              cursor: 'zoom-in',
                              transition: 'none',
                              transform: 'none'
                            }} 
                            onMouseEnter={(e) => { e.currentTarget.style.transform = 'none'; }}
                          />
                        )}
                        {msg.text && (
                          <p style={{ margin: 0, wordBreak: 'break-word', whiteSpace: 'pre-wrap' }}>{msg.text}</p>
                        )}
                      </div>
                    </div>
                    
                    {/* Hover Actions */}
                    <div style={{ 
                      display: 'flex', 
                      gap: '0.25rem',
                      opacity: hoveredMsgId === msg.id ? 1 : 0,
                      pointerEvents: hoveredMsgId === msg.id ? 'auto' : 'none',
                      transition: 'opacity 0.15s ease-in-out',
                      flexShrink: 0
                    }}>
                      <button 
                        onClick={() => handleReplyClick(msg)}
                        title="Reply"
                        style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '0.25rem', color: 'var(--muted-foreground)' }}
                      >
                        <Reply size={14} />
                      </button>
                      {canEdit && (
                        <button 
                          onClick={() => handleEditClick(msg)}
                          title="Edit (within 15m)"
                          style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '0.25rem', color: 'var(--muted-foreground)' }}
                        >
                          <Edit2 size={14} />
                        </button>
                      )}
                      {canDelete && (
                        <button 
                          onClick={() => handleDeleteClick(msg.id!)}
                          title="Delete"
                          style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '0.25rem', color: 'var(--destructive)' }}
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
                </React.Fragment>
              );
            })
          )}
          <div ref={messagesEndRef} />
        </div>

        {isSelectionMode && selectedMessageIds.size > 0 && (
          <div style={{ padding: '0.75rem 1.5rem', backgroundColor: 'var(--primary)', color: 'white', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid rgba(255,255,255,0.1)' }}>
            <span style={{ fontWeight: 600 }}>{selectedMessageIds.size} message(s) selected</span>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button 
                onClick={handleBulkForward}
                disabled={isProcessingBatch}
                className="sh-button"
                style={{ backgroundColor: 'rgba(255,255,255,0.2)', color: 'white', border: 'none', height: 'auto', padding: '0.5rem 1rem' }}
              >
                Forward
              </button>
              <button 
                onClick={handleBulkDelete}
                disabled={isProcessingBatch}
                className="sh-button"
                style={{ backgroundColor: 'var(--destructive)', color: 'white', border: 'none', height: 'auto', padding: '0.5rem 1rem' }}
              >
                Delete
              </button>
            </div>
          </div>
        )}

        {/* Message Input */}
        <div style={{ padding: '1rem', borderTop: '1px solid var(--border)', backgroundColor: 'var(--card)' }}>
          {(replyingTo || editingMessageId) && (
             <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.5rem 1rem', backgroundColor: 'var(--background)', borderRadius: '0.5rem', marginBottom: '0.5rem', fontSize: '0.875rem' }}>
               <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--muted-foreground)' }}>
                 {replyingTo ? <Reply size={14}/> : <Edit2 size={14}/>}
                 <span style={{ fontWeight: 600 }}>{replyingTo ? `Replying to ${replyingTo.userName}` : 'Editing Message'}</span>
                 <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '300px', opacity: 0.7 }}>
                   {replyingTo ? replyingTo.text : ''}
                 </span>
               </div>
               <button 
                 type="button" 
                 onClick={() => { setReplyingTo(null); setEditingMessageId(null); setInputText(''); }} 
                 style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--foreground)' }}
               >
                 <X size={16} />
               </button>
             </div>
          )}
           {imageFile && (
             <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.5rem 1rem', backgroundColor: 'var(--background)', borderRadius: '0.5rem', marginBottom: '0.5rem', fontSize: '0.875rem' }}>
               <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--foreground)' }}>
                 <ImageIcon size={14}/>
                 <span style={{ fontWeight: 600 }}>Attached Image: {imageFile.name}</span>
               </div>
               <button 
                 type="button" 
                 onClick={() => setImageFile(null)} 
                 style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--destructive)' }}
                 disabled={isUploading}
               >
                 <X size={16} />
               </button>
             </div>
           )}
           <form onSubmit={handleSendMessage} style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
             
             <div style={{ position: 'relative' }}>
               <input
                 id="chat-image-upload"
                 type="file"
                 accept="image/*"
                 onChange={(e) => {
                   if (e.target.files && e.target.files[0]) {
                     setImageFile(e.target.files[0]);
                   }
                 }}
                 disabled={isUploading || !!editingMessageId}
                 style={{
                   position: 'absolute',
                   opacity: 0,
                   width: '100%',
                   height: '100%',
                   cursor: (isUploading || !!editingMessageId) ? 'not-allowed' : 'pointer',
                   top: 0,
                   left: 0,
                   zIndex: 10
                 }}
                 title="Attach Image"
               />
               <button 
                 type="button" 
                 className="sh-button sh-button-ghost" 
                 style={{ padding: '0.5rem', height: 'auto', opacity: (isUploading || !!editingMessageId) ? 0.5 : 1 }}
                 disabled={isUploading || !!editingMessageId}
               >
                 <ImageIcon size={20} />
               </button>
             </div>

             <input 
               type="text" 
               className="sh-input" 
               value={inputText}
               onChange={(e) => setInputText(e.target.value)}
               placeholder={imageFile ? "Add a message (optional)..." : "Send a message to the team..."}
               style={{ flex: 1, backgroundColor: 'var(--background)' }}
               disabled={isUploading}
             />
             <button 
               type="submit" 
               className="sh-button sh-button-primary"
               disabled={(!inputText.trim() && !imageFile) || isUploading}
               style={{ padding: '0 1.5rem' }}
             >
               <Send size={18} style={{ marginRight: '0.5rem' }} />
               {isUploading ? 'Sending...' : (editingMessageId ? 'Save' : 'Send')}
             </button>
           </form>
        </div>
      </div>

      {showForwardModal && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="sh-card" style={{ width: '100%', maxWidth: '400px', backgroundColor: 'var(--background)' }}>
            <h2 className="sh-card-title sh-mb-4">Forward Messages</h2>
            <p className="sh-card-description sh-mb-4">Select a channel to forward {selectedMessageIds.size} message(s) to.</p>
            
            <select 
              className="sh-input sh-mb-6"
              value={forwardTargetRoom}
              onChange={(e) => setForwardTargetRoom(e.target.value)}
            >
              <option value="" disabled>Select a target channel...</option>
              {availableRooms.filter(r => r.id !== roomId).length === 0 ? (
                <option value="" disabled>No other channels available</option>
              ) : (
                availableRooms.filter(r => r.id !== roomId).map(r => (
                  <option key={r.id} value={r.id}>{r.name}</option>
                ))
              )}
            </select>

            <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
              <button 
                onClick={() => setShowForwardModal(false)} 
                className="sh-button sh-button-ghost"
                disabled={isProcessingBatch}
              >
                Cancel
              </button>
              <button 
                onClick={confirmForward} 
                className="sh-button sh-button-primary"
                disabled={!forwardTargetRoom || isProcessingBatch}
              >
                {isProcessingBatch ? 'Forwarding...' : 'Confirm Forward'}
              </button>
            </div>
          </div>
        </div>
      )}

      {enlargedImage && (
        <div 
          onClick={() => setEnlargedImage(null)}
          style={{ 
            position: 'fixed', 
            inset: 0, 
            backgroundColor: 'rgba(0,0,0,0.85)', 
            zIndex: 9999, 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center',
            padding: '2rem',
            cursor: 'zoom-out'
          }}
        >
          <img 
            src={enlargedImage} 
            alt="Enlarged attachment" 
            style={{ 
              maxWidth: '100%', 
              maxHeight: '100%', 
              objectFit: 'contain',
              borderRadius: '0.5rem'
            }} 
            onClick={(e) => e.stopPropagation()}
          />
          <button 
            onClick={(e) => { e.stopPropagation(); setEnlargedImage(null); }}
            style={{ position: 'absolute', top: '1.5rem', right: '1.5rem', background: 'rgba(0,0,0,0.5)', borderRadius: '50%', border: 'none', color: 'white', cursor: 'pointer', padding: '0.5rem', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
            title="Close"
          >
            <X size={24} />
          </button>
        </div>
      )}
    </div>
  );

  if (isMaximized) {
    return createPortal(chatContent, document.body);
  }

  return chatContent;
};
