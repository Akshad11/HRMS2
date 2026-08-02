'use client';

import React, { useState, useEffect } from 'react';
import { PageHeader } from '@/components/shared/PageHeader';
import { CompanyApiService, Announcement } from '@/services/CompanyApiService';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useNotificationStore } from '@/stores/useNotificationStore';
import { Megaphone, Plus, X } from 'lucide-react';

export default function AnnouncementsPage() {
  const addToast = useNotificationStore((state) => state.addToast);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState('General');

  useEffect(() => {
    loadAnnouncements();
  }, []);

  async function loadAnnouncements() {
    try {
      const data = await CompanyApiService.getAnnouncements();
      setAnnouncements(data);
    } catch (e) {
      console.error(e);
    }
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await CompanyApiService.createAnnouncement({ title, content, category });
      addToast({ type: 'success', title: 'Announcement Published', message: `${title} has been broadcasted.` });
      setIsModalOpen(false);
      setTitle('');
      setContent('');
      loadAnnouncements();
    } catch (err: any) {
      addToast({ type: 'error', title: 'Action Failed', message: err.message });
    }
  };

  return (
    <div className="space-y-8">
      <PageHeader
        title="Company Announcements & News"
        description="Broadcast company news, policy updates, town hall events, and organizational announcements."
        actions={
          <Button onClick={() => setIsModalOpen(true)} className="font-semibold gap-2 bg-indigo-600 hover:bg-indigo-700 text-white">
            <Plus className="h-4 w-4" />
            New Announcement
          </Button>
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {announcements.map((anc) => (
          <div key={anc.id} className="bg-card border border-border rounded-2xl p-6 space-y-3 shadow-xs">
            <span className="text-[9px] font-bold uppercase tracking-wider text-indigo-600 bg-indigo-50 dark:bg-indigo-950/40 px-2 py-0.5 rounded">
              {anc.category}
            </span>
            <h4 className="text-sm font-bold text-foreground">{anc.title}</h4>
            <p className="text-xs text-muted-foreground leading-relaxed">{anc.content}</p>
          </div>
        ))}
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm" onClick={() => setIsModalOpen(false)} />
          <div className="relative w-full max-w-md bg-card border border-border shadow-2xl rounded-2xl overflow-hidden z-10 p-6 space-y-6">
            <div className="flex items-center justify-between border-b border-border pb-4">
              <h3 className="text-base font-bold text-foreground">Create Announcement</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-muted-foreground hover:text-foreground">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="space-y-4 text-xs">
              <div className="space-y-1">
                <label className="font-bold text-muted-foreground uppercase">Title *</label>
                <Input value={title} onChange={(e) => setTitle(e.target.value)} required className="h-9 text-xs" />
              </div>
              <div className="space-y-1">
                <label className="font-bold text-muted-foreground uppercase">Category</label>
                <select value={category} onChange={(e) => setCategory(e.target.value)} className="w-full h-9 rounded-lg border border-border bg-background px-3 text-xs text-foreground">
                  <option value="General">General</option>
                  <option value="Event">Event</option>
                  <option value="Policy">Policy Update</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="font-bold text-muted-foreground uppercase">Content Message *</label>
                <textarea
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  required
                  rows={4}
                  className="w-full p-3 rounded-lg border border-border bg-background text-xs text-foreground focus:outline-none"
                />
              </div>
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
                <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>Cancel</Button>
                <Button type="submit" className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold">Publish Announcement</Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
