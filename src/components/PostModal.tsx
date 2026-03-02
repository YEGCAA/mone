import React, { useState } from 'react';
import { X, Calendar, Type, Tag, PlayCircle, FileText, Image as ImageIcon, MessageSquare, Pencil, Trash2, History, RotateCcw } from 'lucide-react';
import { Post, Comment } from '../data';
import { cn } from '../utils';
import { supabase } from '../lib/supabase';
import { useEffect } from 'react';

interface PostModalProps {
  post: Post;
  onClose: () => void;
  onUpdate: (post: Post) => void;
}

export function PostModal({ post, onClose, onUpdate }: PostModalProps) {
  const [newComment, setNewComment] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');
  const [showDeleted, setShowDeleted] = useState(false);
  const [comments, setComments] = useState<Comment[]>(post.comments || []);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    fetchComments();
  }, [post.id]);

  const fetchComments = async () => {
    setIsLoading(true);
    const { data, error } = await supabase
      .from('post_comments')
      .select('*')
      .eq('post_id', post.id)
      .order('created_at', { ascending: true });

    if (error) {
      console.error('Error fetching comments:', error);
    } else if (data) {
      const formattedComments: Comment[] = data.map(c => ({
        id: c.id,
        text: c.text,
        date: new Date(c.created_at).toLocaleString('pt-BR', {
          day: '2-digit', month: '2-digit', year: 'numeric',
          hour: '2-digit', minute: '2-digit'
        }),
        isDeleted: c.is_deleted,
        history: c.history
      }));
      setComments(formattedComments);

      // Update parent component state to keep it in sync (optional but good for consistency)
      onUpdate({
        ...post,
        comments: formattedComments
      });
    }
    setIsLoading(false);
  };

  const handleAddComment = async () => {
    if (!newComment.trim()) return;

    setIsLoading(true);
    const { data, error } = await supabase
      .from('post_comments')
      .insert([
        { post_id: post.id, text: newComment }
      ])
      .select();

    if (error) {
      console.error('Error adding comment:', error);
      alert('Erro ao adicionar comentário');
    } else if (data && data[0]) {
      const newCommentObj: Comment = {
        id: data[0].id,
        text: data[0].text,
        date: new Date(data[0].created_at).toLocaleString('pt-BR', {
          day: '2-digit', month: '2-digit', year: 'numeric',
          hour: '2-digit', minute: '2-digit'
        }),
        history: [],
        isDeleted: false
      };

      const updatedComments = [...comments, newCommentObj];
      setComments(updatedComments);
      setNewComment('');

      onUpdate({
        ...post,
        comments: updatedComments
      });
    }
    setIsLoading(false);
  };

  const handleEditComment = async (id: string) => {
    if (!editValue.trim()) return;

    setIsLoading(true);
    const commentToEdit = comments.find(c => c.id === id);
    if (!commentToEdit) return;

    const newHistoryEntry = {
      text: commentToEdit.text,
      date: commentToEdit.date
    };

    const newHistory = [...(commentToEdit.history || []), newHistoryEntry];

    const { error } = await supabase
      .from('post_comments')
      .update({
        text: editValue,
        history: newHistory
      })
      .eq('id', id);

    if (error) {
      console.error('Error editing comment:', error);
      alert('Erro ao editar comentário');
    } else {
      const updatedComments = comments.map(c =>
        c.id === id ? {
          ...c, text: editValue, history: newHistory, date: new Date().toLocaleString('pt-BR', {
            day: '2-digit', month: '2-digit', year: 'numeric',
            hour: '2-digit', minute: '2-digit'
          })
        } : c
      );
      setComments(updatedComments);
      setEditingId(null);
      setEditValue('');
      onUpdate({ ...post, comments: updatedComments });
    }
    setIsLoading(false);
  };

  const handleDeleteComment = async (id: string) => {
    if (!confirm('Tem certeza que deseja excluir? Ele ficará oculto para a maioria dos usuários.')) return;

    setIsLoading(true);
    const { error } = await supabase
      .from('post_comments')
      .update({ is_deleted: true })
      .eq('id', id);

    if (error) {
      console.error('Error deleting comment:', error);
      alert('Erro ao excluir comentário');
    } else {
      const updatedComments = comments.map(c =>
        c.id === id ? { ...c, isDeleted: true } : c
      );
      setComments(updatedComments);
      onUpdate({ ...post, comments: updatedComments });
    }
    setIsLoading(false);
  };

  const handleRestoreComment = async (id: string) => {
    setIsLoading(true);
    const { error } = await supabase
      .from('post_comments')
      .update({ is_deleted: false })
      .eq('id', id);

    if (error) {
      console.error('Error restoring comment:', error);
      alert('Erro ao restaurar comentário');
    } else {
      const updatedComments = comments.map(c =>
        c.id === id ? { ...c, isDeleted: false } : c
      );
      setComments(updatedComments);
      onUpdate({ ...post, comments: updatedComments });
    }
    setIsLoading(false);
  };

  const formatIcons = {
    'Reels': PlayCircle,
    'Carrossel': FileText,
    'Post Estático': ImageIcon,
  };

  const Icon = formatIcons[post.format];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-900/40 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-100 bg-zinc-50/50">
          <div className="flex items-center gap-3">
            <div className={cn(
              "p-2 rounded-lg",
              post.format === 'Reels' ? "bg-pink-100 text-pink-600" :
                post.format === 'Carrossel' ? "bg-blue-100 text-blue-600" :
                  "bg-amber-100 text-amber-600"
            )}>
              <Icon className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-zinc-900 leading-tight">Post {post.id}</h3>
              <p className="text-sm text-zinc-500">{post.theme}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-zinc-400 hover:text-zinc-600 hover:bg-zinc-100 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-zinc-50 p-3 rounded-xl border border-zinc-100">
              <div className="flex items-center gap-2 text-zinc-500 mb-1">
                <Calendar className="w-4 h-4" />
                <span className="text-xs font-medium uppercase tracking-wider">Data</span>
              </div>
              <p className="text-sm font-semibold text-zinc-900">{post.date}</p>
              <p className="text-xs text-zinc-500">{post.dayOfWeek}</p>
            </div>
            <div className="bg-zinc-50 p-3 rounded-xl border border-zinc-100">
              <div className="flex items-center gap-2 text-zinc-500 mb-1">
                <Type className="w-4 h-4" />
                <span className="text-xs font-medium uppercase tracking-wider">Formato</span>
              </div>
              <p className="text-sm font-semibold text-zinc-900">{post.format}</p>
            </div>
            <div className="bg-zinc-50 p-3 rounded-xl border border-zinc-100">
              <div className="flex items-center gap-2 text-zinc-500 mb-1">
                <Tag className="w-4 h-4" />
                <span className="text-xs font-medium uppercase tracking-wider">Funil</span>
              </div>
              <p className="text-sm font-semibold text-zinc-900">{post.funnel}</p>
            </div>
            <div className="bg-zinc-50 p-3 rounded-xl border border-zinc-100">
              <div className="flex items-center gap-2 text-zinc-500 mb-1">
                <div className="w-2 h-2 rounded-full bg-amber-500" />
                <span className="text-xs font-medium uppercase tracking-wider">Status</span>
              </div>
              <p className="text-sm font-semibold text-zinc-900">{post.status}</p>
            </div>
          </div>

          <div className="space-y-6">
            <section>
              <h4 className="text-sm font-semibold text-zinc-900 mb-2 uppercase tracking-wider">Descrição</h4>
              <p className="text-zinc-600 leading-relaxed text-sm">{post.description}</p>
            </section>

            <section>
              <h4 className="text-sm font-semibold text-zinc-900 mb-2 uppercase tracking-wider">Hook</h4>
              <div className="bg-[#5992db]/5 border border-[#5992db]/20 p-4 rounded-xl">
                <p className="text-[#5992db] font-medium text-sm">"{post.hook}"</p>
              </div>
            </section>

            <section>
              <h4 className="text-sm font-semibold text-zinc-900 mb-2 uppercase tracking-wider">Referência</h4>
              <div className="bg-zinc-50 p-3 rounded-xl border border-zinc-100 space-y-2">
                <p className="text-zinc-600 text-sm">{post.reference}</p>
                {post.referenceUrl && (
                  <a
                    href={post.referenceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center text-sm text-[#5992db] hover:text-[#4a7ab8] font-medium"
                  >
                    Ver post de referência ↗
                  </a>
                )}
              </div>
            </section>

            <section>
              <h4 className="text-sm font-semibold text-zinc-900 mb-2 uppercase tracking-wider">Roteiro Completo</h4>
              <div className="bg-zinc-900 text-zinc-300 p-5 rounded-xl overflow-x-auto">
                <pre className="text-sm font-mono whitespace-pre-wrap leading-relaxed">
                  {post.script}
                </pre>
              </div>
            </section>

            <section className="border-t border-zinc-100 pt-6 mt-6">
              <div className="flex items-center justify-between mb-4">
                <h4 className="text-sm font-semibold text-zinc-900 flex items-center gap-2 uppercase tracking-wider">
                  <MessageSquare className="w-4 h-4 text-[#5992db]" />
                  Comentários e Alterações
                </h4>
                {comments.some(c => c.isDeleted) && (
                  <button
                    onClick={() => setShowDeleted(!showDeleted)}
                    className="text-xs text-[#5992db] hover:underline"
                  >
                    {showDeleted ? "Ocultar Excluídos" : "Ver Excluídos"}
                  </button>
                )}
              </div>

              <div className="space-y-4 mb-4">
                {isLoading && comments.length === 0 ? (
                  <p className="text-sm text-zinc-400 animate-pulse">Carregando comentários...</p>
                ) : comments.filter(c => !c.isDeleted || showDeleted).length > 0 ? (
                  comments.filter(c => !c.isDeleted || showDeleted).map(comment => (
                    <div
                      key={comment.id}
                      className={cn(
                        "bg-zinc-50 p-3 rounded-xl border border-zinc-100 animate-in fade-in slide-in-from-top-1 group relative",
                        comment.isDeleted && "opacity-40 grayscale"
                      )}
                    >
                      <div className="flex justify-between items-start mb-1">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-semibold text-zinc-700">Equipe M One</span>
                          {comment.history && comment.history.length > 0 && (
                            <span className="inline-flex items-center gap-1 bg-amber-50 text-amber-600 px-1.5 py-0.5 rounded text-[10px] font-medium border border-amber-100">
                              <History className="w-2.5 h-2.5" /> Editado
                            </span>
                          )}
                          {comment.isDeleted && (
                            <span className="bg-zinc-200 text-zinc-600 px-1.5 py-0.5 rounded text-[10px] font-medium border border-zinc-300">
                              Excluído
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1">
                          <span className="text-[10px] text-zinc-400 mr-2">{comment.date}</span>
                          {!comment.isDeleted ? (
                            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                              <button
                                onClick={() => {
                                  setEditingId(comment.id);
                                  setEditValue(comment.text);
                                }}
                                className="p-1 text-zinc-400 hover:text-[#5992db] hover:bg-white rounded transition-colors"
                                title="Editar"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => handleDeleteComment(comment.id)}
                                className="p-1 text-zinc-400 hover:text-red-500 hover:bg-white rounded transition-colors"
                                title="Excluir"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={() => handleRestoreComment(comment.id)}
                              className="p-1 text-zinc-400 hover:text-[#5992db] hover:bg-white rounded transition-colors"
                              title="Restaurar"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      {editingId === comment.id ? (
                        <div className="space-y-2 mt-2">
                          <textarea
                            value={editValue}
                            onChange={(e) => setEditValue(e.target.value)}
                            className="w-full p-2 bg-white border border-zinc-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#5992db]/20 focus:border-[#5992db] min-h-[60px]"
                          />
                          <div className="flex justify-end gap-2">
                            <button
                              onClick={() => setEditingId(null)}
                              className="px-3 py-1 text-xs text-zinc-500 hover:text-zinc-700"
                            >
                              Cancelar
                            </button>
                            <button
                              onClick={() => handleEditComment(comment.id)}
                              className="px-3 py-1 text-xs bg-[#5992db] text-white rounded-md hover:bg-[#4a7ab8]"
                            >
                              Salvar
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-2">
                          <p className="text-sm text-zinc-600 whitespace-pre-wrap">{comment.text}</p>
                          {comment.history && comment.history.length > 0 && (
                            <details className="mt-2 group/history">
                              <summary className="text-[10px] text-zinc-400 cursor-pointer hover:text-zinc-600 list-none flex items-center gap-1">
                                <History className="w-2.5 h-2.5" /> Ver histórico ({comment.history.length})
                              </summary>
                              <div className="mt-2 space-y-2 pl-4 border-l-2 border-zinc-100">
                                {comment.history.slice().reverse().map((h: any, i: number) => (
                                  <div key={i} className="text-xs">
                                    <div className="text-[9px] text-zinc-400 mb-0.5">{h.date} (Versão anterior)</div>
                                    <p className="text-zinc-500 italic">"{h.text}"</p>
                                  </div>
                                ))}
                              </div>
                            </details>
                          )}
                        </div>
                      )}
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-zinc-400 italic">Nenhum comentário ainda. Adicione sugestões ou alterações abaixo.</p>
                )}
              </div>

              <div className="flex flex-col gap-2">
                <textarea
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  placeholder="Adicione um comentário, sugestão de alteração ou nota..."
                  className="w-full min-h-[80px] p-3 bg-white border border-zinc-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#5992db]/20 focus:border-[#5992db] resize-none"
                />
                <div className="flex justify-end">
                  <button
                    onClick={handleAddComment}
                    disabled={!newComment.trim() || isLoading}
                    className="px-4 py-2 bg-[#5992db] text-white rounded-lg text-sm font-medium hover:bg-[#4a7ab8] transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                  >
                    {isLoading ? 'Salvando...' : 'Adicionar Comentário'}
                  </button>
                </div>
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
