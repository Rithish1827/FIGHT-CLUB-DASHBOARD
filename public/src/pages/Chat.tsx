import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../components/AuthProvider';
import { subscribeToChat, sendChatMessage, editChatMessage, deleteChatMessage, uploadProofImage } from '../lib/store';
import type { ChatMessage } from '../lib/store';
import { Send, MessageSquare, Edit2, Reply, X, Trash2, Image as ImageIcon } from 'lucide-react';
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

  useEffect(() => {
    const unsubscribe = subscribeToChat(roomId, (newMessages) => {
      setMessages(newMessages);
    });
    return () => unsubscribe();
  }, [roomId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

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
        setEditingMessageId(null);
      } else {
        await sendChatMessage(
          inputText.trim(), 
          currentUser.id, 
          currentUser.name, 
          currentUser.role,
          roomId,
          replyingTo ? { id: replyingTo.id!, userName: replyingTo.userName, text: replyingTo.text } : undefined,
          encodedImage
        );
        setReplyingTo(null);
        setImageFile(null);
      }
      setInputText('');
    } catch (err) {
      console.error('Failed to send message:', err);
    } finally {
      setIsUploading(false);
      // Reset file input value manually to allow selecting the same file again if desired
      const fileInput = document.getElementById('chat-image-upload') as HTMLInputElement;
      if (fileInput) fileInput.value = '';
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

  if (!currentUser) return <div style={{ padding: '2rem' }}>Loading Auth...</div>;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', padding: '2rem', maxWidth: '1200px', margin: '0 auto', width: '100%' }}>
      <div className="sh-mb-6">
        <h1 style={{ fontSize: '1.875rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <MessageSquare style={{ color: 'var(--primary)' }} />
          {roomName}
        </h1>
        <p className="sh-card-description" style={{ fontSize: '1rem' }}>{description}</p>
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
            messages.map((msg) => {
              const isMe = msg.userId === currentUser.id;
              const isCaptain = msg.userRole === 'CAPTAIN';
              const canEdit = isMe && (Date.now() - msg.createdAt < 15 * 60 * 1000);
              const canDelete = isMe || currentUser.role === 'CAPTAIN';

              return (
                <div 
                  key={msg.id} 
                  onMouseEnter={() => setHoveredMsgId(msg.id!)}
                  onMouseLeave={() => setHoveredMsgId(null)}
                  style={{ 
                    display: 'flex', 
                    flexDirection: 'column', 
                    alignItems: isMe ? 'flex-end' : 'flex-start',
                    width: '100%',
                    position: 'relative'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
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

                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexDirection: isMe ? 'row-reverse' : 'row', maxWidth: '85%' }}>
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
                            style={{ 
                              maxWidth: '100%', 
                              borderRadius: '0.5rem', 
                              marginBottom: msg.text ? '0.5rem' : 0,
                              maxHeight: '300px',
                              objectFit: 'contain',
                              backgroundColor: 'rgba(0,0,0,0.05)'
                            }} 
                          />
                        )}
                        {msg.text && (
                          <p style={{ margin: 0, wordBreak: 'break-word', whiteSpace: 'pre-wrap' }}>{msg.text}</p>
                        )}
                      </div>
                    </div>
                    
                    {/* Hover Actions */}
                    {hoveredMsgId === msg.id && (
                      <div style={{ display: 'flex', gap: '0.25rem' }}>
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
                    )}
                  </div>
                </div>
              );
            })
          )}
          <div ref={messagesEndRef} />
        </div>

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
    </div>
  );
};
